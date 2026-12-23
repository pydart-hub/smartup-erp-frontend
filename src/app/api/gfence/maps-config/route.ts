import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  canUseStaffPunch,
  getErpSession,
  gfenceGetMapsConfig,
} from "@/lib/server/gfenceClient";

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canUseStaffPunch(session.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const data = await gfenceGetMapsConfig();
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load Google Maps config" }, { status: 502 });
  }
}
