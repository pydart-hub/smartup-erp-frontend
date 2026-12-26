import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  canUseStaffPunch,
  getErpSession,
  gfenceGetAttendance,
  isGfenceAdminRole,
} from "@/lib/server/gfenceClient";

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canUseStaffPunch(session.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const isAdmin = isGfenceAdminRole(session.roles);
  const requestedEmail = sp.get("email")?.trim().toLowerCase();
  const rawLimit = sp.get("limit");
  const parsedLimit = rawLimit ? Number(rawLimit) : NaN;

  try {
    const data = await gfenceGetAttendance({
      from: sp.get("from") || undefined,
      to: sp.get("to") || undefined,
      branchCode: isAdmin ? sp.get("branchCode") || undefined : undefined,
      email: isAdmin ? requestedEmail : session.email,
      limit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined,
    });
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to fetch geofence attendance" }, { status: 502 });
  }
}
