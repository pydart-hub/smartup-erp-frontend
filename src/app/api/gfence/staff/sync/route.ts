import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  getErpSession,
  gfenceSyncStaff,
  isGfenceAdminRole,
} from "@/lib/server/gfenceClient";

export async function POST(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isGfenceAdminRole(session.roles)) {
    return NextResponse.json({ error: "Forbidden: HR or Director access required" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    staff?: Array<{
      email: string;
      fullName: string;
      branchCode?: string;
      branchName?: string;
      role?: "STAFF" | "MANAGER" | "ADMIN";
      isActive?: boolean;
    }>;
  } | null;

  if (!body || !Array.isArray(body.staff) || body.staff.length === 0) {
    return NextResponse.json({ error: "staff array is required" }, { status: 400 });
  }

  try {
    const data = await gfenceSyncStaff(body.staff);
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to sync staff with G-Fence" }, { status: 502 });
  }
}
