import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  getErpSession,
  gfenceGetRules,
  gfenceUpdateRules,
  isGfenceAdminRole,
  type GfenceRulesPayload,
} from "@/lib/server/gfenceClient";

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isGfenceAdminRole(session.roles)) {
    return NextResponse.json({ error: "Forbidden: HR or Director access required" }, { status: 403 });
  }

  try {
    const data = await gfenceGetRules();
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load G-Fence rules" }, { status: 502 });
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

  const body = (await request.json().catch(() => null)) as GfenceRulesPayload | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid rules payload" }, { status: 400 });
  }

  try {
    const data = await gfenceUpdateRules(body);
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update G-Fence rules" }, { status: 502 });
  }
}
