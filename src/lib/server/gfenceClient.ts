import type { NextRequest } from "next/server";
import { getCloudflareEnv, getRuntimeEnv } from "@/lib/server/cloudflareEnv";
import { getSalesUserBranches } from "@/lib/utils/constants";

export interface ErpSessionUser {
  email: string;
  fullName: string;
  roles: string[];
  allowedCompanies: string[];
  defaultCompany: string;
}

export class GfenceClientError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = "GFENCE_ERROR") {
    super(message);
    this.name = "GfenceClientError";
    this.status = status;
    this.code = code;
  }
}

const GFENCE_ADMIN_ROLES = new Set([
  "HR Manager",
  "HR User",
  "Director",
  "Management",
  "Administrator",
  "System Manager",
]);

/** Parse and normalize the smartup_session cookie from an incoming request. */
export function getErpSession(request: NextRequest): ErpSessionUser | null {
  try {
    const raw = request.cookies.get("smartup_session")?.value;
    if (!raw) return null;
    const sessionData = JSON.parse(Buffer.from(raw, "base64").toString()) as {
      email?: string;
      full_name?: string;
      roles?: string[];
      allowed_companies?: string[];
      default_company?: string;
    };
    const email = String(sessionData.email || "").trim().toLowerCase();
    if (!email) return null;

    const roles = Array.isArray(sessionData.roles) ? sessionData.roles : [];
    let allowedCompanies = Array.isArray(sessionData.allowed_companies)
      ? sessionData.allowed_companies
      : [];
    let defaultCompany = String(sessionData.default_company || "").trim();

    if (roles.includes("Sales User")) {
      const mapped = getSalesUserBranches(email);
      if (mapped.length > 0) {
        allowedCompanies = mapped;
        if (!defaultCompany || !mapped.includes(defaultCompany)) {
          defaultCompany = mapped[0];
        }
      }
    }

    return {
      email,
      fullName: String(sessionData.full_name || email).trim(),
      roles,
      allowedCompanies,
      defaultCompany,
    };
  } catch {
    return null;
  }
}

export function isGfenceAdminRole(roles: string[]): boolean {
  return roles.some((r) => GFENCE_ADMIN_ROLES.has(r));
}

export function canUseStaffPunch(roles: string[]): boolean {
  if (roles.length === 0) return false;
  if (roles.includes("Parent")) return false;
  return roles.some((r) => r !== "All" && r !== "Guest");
}

export async function isFrappeCheckinSyncEnabled(): Promise<boolean> {
  return (await getRuntimeEnv("GFENCE_SYNC_TO_FRAPPE")) === "true";
}

export async function getGfenceConfig() {
  const cfEnv = await getCloudflareEnv();
  const workspaceSlug =
    (await getRuntimeEnv("GFENCE_WORKSPACE_SLUG"))?.trim().toLowerCase() || "smartup-stag";
  const adminKey = (await getRuntimeEnv("GFENCE_ADMIN_KEY"))?.trim() || "";
  const baseUrl =
    (await getRuntimeEnv("GFENCE_API_URL"))?.trim().replace(/\/+$/, "") ||
    "https://gfence-api-staging.stibelabs.workers.dev";

  const serviceFetcher = (cfEnv.GFENCE_API as { fetch?: typeof fetch } | undefined) ?? null;

  return {
    workspaceSlug,
    adminKey,
    baseUrl,
    hasServiceBinding: Boolean(serviceFetcher && typeof serviceFetcher.fetch === "function"),
    serviceFetcher,
  };
}

interface GfenceFetchOptions {
  method?: string;
  body?: unknown;
  asAdmin?: boolean;
  bearerToken?: string;
}

/**
 * Execute an authenticated request against gfence-api-staging.
 * Uses Cloudflare Service Binding (`env.GFENCE_API`) on the edge, falling back
 * to `GFENCE_API_URL` over HTTPS in local Node/Vite development.
 */
export async function gfenceFetch<T = unknown>(
  path: string,
  options: GfenceFetchOptions = {},
): Promise<T> {
  const cfg = await getGfenceConfig();
  const headers = new Headers({
    Accept: "application/json",
    "X-Workspace-Slug": cfg.workspaceSlug,
  });

  if (options.asAdmin) {
    if (!cfg.adminKey) {
      throw new GfenceClientError("GFENCE_ADMIN_KEY is not configured.", 503, "GFENCE_UNCONFIGURED");
    }
    headers.set("X-Admin-Key", cfg.adminKey);
  }

  if (options.bearerToken) {
    headers.set("Authorization", `Bearer ${options.bearerToken}`);
  }

  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const method = options.method || "GET";
  const targetUrl = cfg.hasServiceBinding
    ? `https://${cfg.workspaceSlug}.gfence.in${path}`
    : `${cfg.baseUrl}${path}`;

  const res = cfg.hasServiceBinding && cfg.serviceFetcher?.fetch
    ? await cfg.serviceFetcher.fetch(targetUrl, { method, headers, body })
    : await fetch(targetUrl, { method, headers, body, cache: "no-store" });

  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  } | null;

  if (!res.ok || !json?.success) {
    const msg = json?.error?.message || `G-Fence request failed (${res.status})`;
    const code = json?.error?.code || "GFENCE_REQUEST_FAILED";
    throw new GfenceClientError(msg, res.status, code);
  }

  return json.data as T;
}

export async function gfenceHealthCheck() {
  const cfg = await getGfenceConfig();
  const data = await gfenceFetch<{ status: string; service: string }>("/health");
  return {
    workspaceSlug: cfg.workspaceSlug,
    serviceBindingActive: cfg.hasServiceBinding,
    gfence: data,
  };
}

export async function gfenceListBranches() {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{
    tenant: { id: string; slug: string; name: string };
    branches: Array<Record<string, unknown>>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/branches`, {
    asAdmin: true,
  });
}

export async function gfenceUpsertBranch(payload: {
  name: string;
  code?: string;
  location?: string;
  timezone?: string;
  lat: number;
  lng: number;
  boundaryType?: "CIRCLE" | "POLYGON" | "NONE";
  centerLat?: number;
  centerLng?: number;
  radiusMeters?: number;
  polygon?: Array<{ lat: number; lng: number }>;
}) {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{ branch: Record<string, unknown>; created: boolean }>(
    `/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/branches`,
    {
      method: "POST",
      body: payload,
      asAdmin: true,
    },
  );
}

export async function gfenceSyncStaff(
  staff: Array<{
    email: string;
    fullName: string;
    branchCode?: string;
    branchName?: string;
    role?: "STAFF" | "MANAGER" | "ADMIN";
    isActive?: boolean;
  }>,
) {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{
    created: number;
    updated: number;
    users: Array<Record<string, unknown>>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/staff/sync`, {
    method: "POST",
    body: { staff },
    asAdmin: true,
  });
}

export async function gfenceExchangeStaffSession(payload: {
  email: string;
  fullName?: string;
  branchCode?: string;
  branchName?: string;
}) {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{
    accessToken: string;
    refreshToken: string;
    user: Record<string, unknown>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/staff/session-exchange`, {
    method: "POST",
    body: payload,
    asAdmin: true,
  });
}

export async function gfenceGetAttendance(params: {
  from?: string;
  to?: string;
  branchCode?: string;
  email?: string;
  limit?: number;
}) {
  const { workspaceSlug } = await getGfenceConfig();
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.branchCode) qs.set("branchCode", params.branchCode);
  if (params.email) qs.set("email", params.email);
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  return gfenceFetch<{
    tenant: { id: string; slug: string; name: string };
    records: Array<Record<string, unknown>>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/attendance${suffix}`, {
    asAdmin: true,
  });
}

export async function gfenceListAdminRequests(params?: { status?: string; limit?: number }) {
  const { workspaceSlug } = await getGfenceConfig();
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  if (params?.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  return gfenceFetch<{
    tenant: { id: string; slug: string; name: string };
    leaveRequests: Array<Record<string, unknown>>;
    wfhRequests: Array<Record<string, unknown>>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/requests${suffix}`, {
    asAdmin: true,
  });
}

export async function gfenceReviewRequest(
  kind: "leave" | "wfh",
  id: string,
  payload: { status: "APPROVED" | "REJECTED"; reviewNote?: string; reviewerId?: string },
) {
  return gfenceFetch<{ id: string; status: string }>(
    `/api/v1/admin/${kind}/${encodeURIComponent(id)}/review`,
    {
      method: "PATCH",
      body: payload,
      asAdmin: true,
    },
  );
}

export async function gfenceGetMapsConfig() {
  const { workspaceSlug } = await getGfenceConfig();
  try {
    const data = await gfenceFetch<{ enabled: boolean; apiKey: string | null }>(
      `/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/maps/config`,
      { asAdmin: true },
    );
    if (data.apiKey) {
      return data;
    }
  } catch {
    // Fall back to ERP runtime key if admin maps/config is not reachable
  }

  const fallbackKey =
    (await getRuntimeEnv("GOOGLE_MAPS_API_KEY"))?.trim() ||
    (await getRuntimeEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY"))?.trim() ||
    null;

  return {
    enabled: Boolean(fallbackKey),
    apiKey: fallbackKey,
  };
}

export async function gfenceListStaff(params?: { branchId?: string; search?: string; limit?: number }) {
  const { workspaceSlug } = await getGfenceConfig();
  const qs = new URLSearchParams();
  if (params?.branchId) qs.set("branchId", params.branchId);
  if (params?.search) qs.set("search", params.search);
  qs.set("limit", String(params?.limit ?? 500));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  return gfenceFetch<{
    tenant: { id: string; slug: string; name: string };
    staff: Array<Record<string, unknown>>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/staff${suffix}`, {
    asAdmin: true,
  });
}

export async function gfenceUpsertStaffMember(payload: {
  email: string;
  fullName: string;
  branchId?: string | null;
  visitingBranchIds?: string[];
  branchCode?: string;
  branchName?: string;
  role?: "STAFF" | "MANAGER" | "ADMIN";
  isActive?: boolean;
  password?: string;
  pin?: string;
}) {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{ staff: Record<string, unknown>; created: boolean }>(
    `/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/staff`,
    {
      method: "POST",
      body: payload,
      asAdmin: true,
    },
  );
}

export interface GfenceRulesPayload {
  punchToleranceMeters?: number;
  maxGpsAccuracyMeters?: number | null;
  locationPingMs?: number;
  locationTrackingEnabled?: boolean;
  allowRepunchSameDay?: boolean;
  manualBreaksEnabled?: boolean;
  punchOutInsideGeofence?: boolean;
  overtimeEnabled?: boolean;
  autoPunchOutEnabled?: boolean;
  overtimeAtBranchMinutes?: number;
  autoPunchOutAfterMinutes?: number;
  lateGraceMinutes?: number;
  paidAwayMinutesPerDay?: number;
  operatingStart?: string;
  operatingEnd?: string;
  punchBranchPolicy?: "ASSIGNED_ONLY" | "ANY_TENANT_BRANCH";
}

export async function gfenceGetRules() {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{
    tenant: { id: string; slug: string; name: string };
    rules: Record<string, unknown>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/rules`, {
    asAdmin: true,
  });
}

export async function gfenceUpdateRules(payload: GfenceRulesPayload) {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{
    tenant: { id: string; slug: string; name: string };
    rules: Record<string, unknown>;
  }>(`/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/rules`, {
    method: "PATCH",
    body: payload,
    asAdmin: true,
  });
}

export async function gfenceUpdateStaffMember(
  userId: string,
  payload: {
    fullName?: string;
    branchId?: string | null;
    visitingBranchIds?: string[];
    branchCode?: string;
    branchName?: string;
    role?: "STAFF" | "MANAGER" | "ADMIN";
    isActive?: boolean;
    password?: string;
    pin?: string;
  },
) {
  const { workspaceSlug } = await getGfenceConfig();
  return gfenceFetch<{ staff: Record<string, unknown> }>(
    `/api/v1/admin/tenants/${encodeURIComponent(workspaceSlug)}/staff/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      body: payload,
      asAdmin: true,
    },
  );
}
