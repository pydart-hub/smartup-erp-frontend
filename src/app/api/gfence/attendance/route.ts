import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  getErpSession,
  gfenceGetAttendance,
  isGfenceManagerRole,
} from "@/lib/server/gfenceClient";

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const isManager = isGfenceManagerRole(session.roles);
  const requestedEmail = sp.get("email")?.trim().toLowerCase();

  try {
    const data = await gfenceGetAttendance({
      from: sp.get("from") || undefined,
      to: sp.get("to") || undefined,
      branchCode: sp.get("branchCode") || undefined,
      email: isManager ? requestedEmail : session.email,
      limit: sp.get("limit") ? Number(sp.get("limit")) : undefined,
    });
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to fetch geofence attendance" }, { status: 502 });
  }
}
