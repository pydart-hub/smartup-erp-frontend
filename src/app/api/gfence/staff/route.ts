import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  getErpSession,
  gfenceListStaff,
  gfenceUpdateStaffMember,
  gfenceUpsertStaffMember,
  isGfenceAdminRole,
} from "@/lib/server/gfenceClient";

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isGfenceAdminRole(session.roles)) {
    return NextResponse.json({ error: "Forbidden: HR or Director access required" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const rawLimit = sp.get("limit");
  const parsedLimit = rawLimit ? Number(rawLimit) : NaN;
  try {
    const data = await gfenceListStaff({
      branchId: sp.get("branchId") || undefined,
      search: sp.get("search") || undefined,
      limit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined,
    });
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load G-Fence staff" }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isGfenceAdminRole(session.roles)) {
    return NextResponse.json({ error: "Forbidden: HR or Director access required" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    email?: string;
    fullName?: string;
    branchId?: string | null;
    visitingBranchIds?: string[];
    branchCode?: string;
    branchName?: string;
    role?: "STAFF" | "MANAGER" | "ADMIN";
    isActive?: boolean;
    password?: string;
    pin?: string;
  } | null;

  if (!body?.email || !body?.fullName) {
    return NextResponse.json({ error: "email and fullName are required" }, { status: 400 });
  }

  try {
    const data = await gfenceUpsertStaffMember({
      email: body.email,
      fullName: body.fullName,
      branchId: body.branchId,
      visitingBranchIds: Array.isArray(body.visitingBranchIds) ? body.visitingBranchIds : undefined,
      branchCode: body.branchCode,
      branchName: body.branchName,
      role: body.role,
      isActive: body.isActive,
      password: body.password || undefined,
      pin: body.pin || undefined,
    });
    return NextResponse.json({ data }, { status: data.created ? 201 : 200 });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save G-Fence staff" }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isGfenceAdminRole(session.roles)) {
    return NextResponse.json({ error: "Forbidden: HR or Director access required" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    userId?: string;
    fullName?: string;
    branchId?: string | null;
    visitingBranchIds?: string[];
    branchCode?: string;
    branchName?: string;
    role?: "STAFF" | "MANAGER" | "ADMIN";
    isActive?: boolean;
    password?: string;
    pin?: string;
  } | null;

  if (!body?.userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const updatePayload: Parameters<typeof gfenceUpdateStaffMember>[1] = {};
  if (typeof body.fullName === "string") updatePayload.fullName = body.fullName;
  if (body.branchId !== undefined) updatePayload.branchId = body.branchId;
  if (Array.isArray(body.visitingBranchIds)) updatePayload.visitingBranchIds = body.visitingBranchIds;
  if (typeof body.branchCode === "string") updatePayload.branchCode = body.branchCode;
  if (typeof body.branchName === "string") updatePayload.branchName = body.branchName;
  if (body.role) updatePayload.role = body.role;
  if (typeof body.isActive === "boolean") updatePayload.isActive = body.isActive;
  if (typeof body.password === "string" && body.password.trim()) {
    updatePayload.password = body.password.trim();
  }
  if (typeof body.pin === "string" && body.pin.trim()) {
    updatePayload.pin = body.pin.trim();
  }

  try {
    const data = await gfenceUpdateStaffMember(body.userId, updatePayload);
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update G-Fence staff assignment" }, { status: 502 });
  }
}
