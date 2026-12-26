export interface GfenceBranchRecord {
  id: string;
  tenant_id: string;
  name: string;
  code: string | null;
  location: string | null;
  timezone: string | null;
  lat: number | null;
  lng: number | null;
  boundary_type: "CIRCLE" | "POLYGON" | "NONE";
  center_lat: number | null;
  center_lng: number | null;
  radius_meters: number | null;
  polygon_json: string | null;
  updated_at?: string;
}

export interface GfenceAttendanceRecord {
  id: string;
  workDate: string;
  status: string;
  punchInAt: string | null;
  punchOutAt: string | null;
  minutesWorked: number;
  minutesOnBreak: number;
  secondsOnBreak?: number;
  secondsOutsideGeofence: number;
  atBranchSeconds?: number;
  overtimeMinutes: number;
  punchInDistanceMeters: number | null;
  punchOutDistanceMeters: number | null;
  isWfh: boolean;
  wfhType: string | null;
  sessionCount: number;
  isOnBreak: boolean;
  activeBreakStartedAt?: string | null;
  openSessionPunchInAt?: string | null;
  isVisiting?: boolean;
  mainBranchName?: string | null;
  user: { id: string; email: string; fullName: string };
  branch: { id: string; name: string | null; code: string | null } | null;
}

export interface GfenceAttendanceRules {
  punchToleranceMeters: number;
  maxGpsAccuracyMeters: number | null;
  locationPingMs: number;
  locationTrackingEnabled: boolean;
  allowRepunchSameDay: boolean;
  manualBreaksEnabled: boolean;
  punchOutInsideGeofence: boolean;
  overtimeEnabled: boolean;
  autoPunchOutEnabled: boolean;
  overtimeAtBranchMinutes: number;
  autoPunchOutAfterMinutes: number;
  lateGraceMinutes: number;
  paidAwayMinutesPerDay: number;
  operatingStart: string;
  operatingEnd: string;
  punchBranchPolicy?: "ASSIGNED_ONLY" | "ANY_TENANT_BRANCH";
}

export interface GfenceHealthResponse {
  ok: boolean;
  workspaceSlug?: string;
  serviceBindingActive?: boolean;
  gfence?: { status: string; service: string };
  error?: string;
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as {
    data?: T;
    error?: string;
  } | null;
  if (!res.ok) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return (json?.data ?? json) as T;
}

export function getGfenceLocalDate(timeZone = "Asia/Kolkata"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().split("T")[0];
  }
}

export async function getGfenceHealth(): Promise<GfenceHealthResponse> {
  const res = await fetch("/api/gfence/health", { cache: "no-store" });
  return (await res.json()) as GfenceHealthResponse;
}

export async function getGfenceBranches(): Promise<{
  tenant: { id: string; slug: string; name: string };
  branches: GfenceBranchRecord[];
}> {
  const res = await fetch("/api/gfence/branches", { cache: "no-store" });
  return parseApiJson(res);
}

export async function getGfenceMapsConfig(): Promise<{
  enabled: boolean;
  apiKey: string | null;
}> {
  const res = await fetch("/api/gfence/maps-config", { cache: "no-store" });
  return parseApiJson(res);
}

export async function saveGfenceBranch(payload: {
  name: string;
  code?: string;
  location?: string;
  timezone?: string;
  lat: number;
  lng: number;
  boundaryType?: "CIRCLE" | "POLYGON" | "NONE";
  radiusMeters?: number;
  polygon?: Array<{ lat: number; lng: number }>;
}) {
  const res = await fetch("/api/gfence/branches", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<{ branch: GfenceBranchRecord; created: boolean }>(res);
}

export async function syncGfenceStaff(
  staff: Array<{
    email: string;
    fullName: string;
    branchCode?: string;
    branchName?: string;
    role?: "STAFF" | "MANAGER" | "ADMIN";
    isActive?: boolean;
  }>,
) {
  const res = await fetch("/api/gfence/staff/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ staff }),
  });
  return parseApiJson<{ created: number; updated: number; users: Array<Record<string, unknown>> }>(res);
}

export async function getGfenceAttendance(params: {
  from?: string;
  to?: string;
  branchCode?: string;
  email?: string;
  limit?: number;
}) {
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.branchCode) qs.set("branchCode", params.branchCode);
  if (params.email) qs.set("email", params.email);
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  const res = await fetch(`/api/gfence/attendance${suffix}`, { cache: "no-store" });
  return parseApiJson<{
    tenant: { id: string; slug: string; name: string };
    paidAwayMinutesPerDay?: number;
    records: GfenceAttendanceRecord[];
  }>(res);
}

export async function getGfenceRules() {
  const res = await fetch("/api/gfence/rules", { cache: "no-store" });
  return parseApiJson<{
    tenant: { id: string; slug: string; name: string };
    rules: GfenceAttendanceRules;
  }>(res);
}

export async function updateGfenceRules(payload: Partial<GfenceAttendanceRules>) {
  const res = await fetch("/api/gfence/rules", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<{
    tenant: { id: string; slug: string; name: string };
    rules: GfenceAttendanceRules;
  }>(res);
}

export async function getGfencePunchStatus() {
  const res = await fetch("/api/gfence/punch", { cache: "no-store" });
  const json = (await res.json().catch(() => null)) as {
    data?: Record<string, unknown>;
    frappeSyncEnabled?: boolean;
    error?: string;
  } | null;
  if (!res.ok && !json?.error) {
    return { error: `Failed to fetch punch status (${res.status})` };
  }
  return json ?? { error: "Invalid server response" };
}

export interface GfenceVisitingBranchRef {
  id: string;
  name: string | null;
  code: string | null;
}

export interface GfenceStaffRecord {
  id: string;
  email: string;
  fullName: string;
  role: "STAFF" | "MANAGER" | "ADMIN";
  isActive: boolean;
  branchId: string | null;
  branch: { id: string; name: string | null; code: string | null } | null;
  visitingBranchIds?: string[];
  visitingBranches?: GfenceVisitingBranchRef[];
  verification: {
    enrolled: boolean;
    enrolledMethod: string | null;
    hasPin: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export async function getGfenceStaff(params?: { branchId?: string; search?: string; limit?: number }) {
  const qs = new URLSearchParams();
  if (params?.branchId) qs.set("branchId", params.branchId);
  if (params?.search) qs.set("search", params.search);
  qs.set("limit", String(params?.limit ?? 500));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`/api/gfence/staff${suffix}`, { cache: "no-store" });
  return parseApiJson<{
    tenant: { id: string; slug: string; name: string };
    staff: GfenceStaffRecord[];
  }>(res);
}

export async function saveGfenceStaffMember(payload: {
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
  const res = await fetch("/api/gfence/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<{ staff: GfenceStaffRecord; created: boolean }>(res);
}

export async function updateGfenceStaffAssignment(payload: {
  userId: string;
  fullName?: string;
  branchId?: string | null;
  visitingBranchIds?: string[];
  role?: "STAFF" | "MANAGER" | "ADMIN";
  isActive?: boolean;
  password?: string;
  pin?: string;
}) {
  const res = await fetch("/api/gfence/staff", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<{ staff: GfenceStaffRecord }>(res);
}

export interface LocationPingResult {
  updated: boolean;
  autoPunchedOut?: boolean;
  secondsOutsideGeofence?: number;
  withinTolerance?: boolean | null;
  autoPunchOutInSeconds?: number | null;
  isPostShift?: boolean;
  isOvertime?: boolean;
}

export async function sendGfenceLocationPing(payload: {
  lat?: number;
  lng?: number;
  isLocationEnabled?: boolean;
  accuracyMeters?: number;
}) {
  const res = await fetch("/api/gfence/punch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "location-ping",
      ...payload,
    }),
  });
  return parseApiJson<LocationPingResult>(res);
}

export async function submitGfencePunch(payload: {
  action: "punch-in" | "punch-out" | "break-start" | "break-end";
  lat: number;
  lng: number;
  accuracyMeters?: number;
  branchId?: string;
  repunchReason?: string;
  verificationMethod?: "GEOFENCE_TAP" | "FACE" | "FACE_PHOTO" | "PIN";
  pin?: string;
}) {
  const res = await fetch("/api/gfence/punch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: Record<string, unknown>;
    frappeSync?: string;
    error?: string;
  } | null;
  if (!res.ok) {
    throw new Error(json?.error || `Punch failed (${res.status})`);
  }
  return json;
}

export interface GfenceLeaveRequest {
  id: string;
  leaveDate: string;
  toDate?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | string;
  leaveType: string;
  isHalfDay?: boolean;
  halfDaySlot?: string | null;
  totalDays: number;
  paidDays?: number;
  unpaidDays?: number;
  reason?: string | null;
  reviewNote?: string | null;
  createdAt?: string;
  user?: { id: string; email: string; fullName: string };
  branchName?: string | null;
}

export interface GfenceWfhRequest {
  id: string;
  wfhDate: string;
  type: "WFH" | "FIELD_WORK" | string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | string;
  reason?: string | null;
  reviewNote?: string | null;
  wfhLatitude?: number | null;
  wfhLongitude?: number | null;
  wfhRadiusMeters?: number | null;
  createdAt?: string;
  user?: { id: string; email: string; fullName: string };
  branchName?: string | null;
}

export interface GfenceLeaveSummary {
  pending?: number;
  updates?: number;
  balance?: {
    year?: number;
    quota?: number;
    accruedToDate?: number;
    taken?: number;
    pending?: number;
    remaining?: number;
    available?: number;
    compOffCredits?: number;
  };
}

export async function getGfenceMyRequests() {
  const res = await fetch("/api/gfence/my-requests", { cache: "no-store" });
  return parseApiJson<{
    leaveRequests: GfenceLeaveRequest[];
    summary: GfenceLeaveSummary | null;
    wfhRequests: GfenceWfhRequest[];
  }>(res);
}

export async function submitGfenceLeaveRequest(payload: {
  leaveDate: string;
  toDate?: string;
  dutyStartTime?: string;
  dutyEndTime?: string;
  leaveType: "PAID" | "CASUAL" | "MEDICAL" | "LOP" | "COMP_OFF";
  isHalfDay?: boolean;
  halfDaySlot?: "FIRST_HALF" | "SECOND_HALF";
  reason?: string;
}) {
  const res = await fetch("/api/gfence/my-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "leave", ...payload }),
  });
  return parseApiJson<{ request: GfenceLeaveRequest }>(res);
}

export async function submitGfenceWfhRequest(payload: {
  wfhDate: string;
  type: "WFH" | "FIELD_WORK";
  wfhLatitude?: number;
  wfhLongitude?: number;
  reason?: string;
}) {
  const res = await fetch("/api/gfence/my-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "wfh", ...payload }),
  });
  return parseApiJson<{ request: GfenceWfhRequest }>(res);
}

export async function cancelGfenceMyRequest(kind: "leave" | "wfh", id: string) {
  const res = await fetch("/api/gfence/my-requests", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, id }),
  });
  return parseApiJson<{ cancelled: boolean }>(res);
}

export async function getGfenceAdminRequests(params?: { status?: string; limit?: number }) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  if (params?.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`/api/gfence/requests${suffix}`, { cache: "no-store" });
  return parseApiJson<{
    tenant: { id: string; slug: string; name: string };
    leaveRequests: GfenceLeaveRequest[];
    wfhRequests: GfenceWfhRequest[];
  }>(res);
}

export async function reviewGfenceRequest(payload: {
  kind: "leave" | "wfh";
  id: string;
  status: "APPROVED" | "REJECTED";
  reviewNote?: string;
}) {
  const res = await fetch("/api/gfence/requests", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<{ id: string; status: string }>(res);
}
