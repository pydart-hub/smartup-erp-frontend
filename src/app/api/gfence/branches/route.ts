import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  getErpSession,
  gfenceListBranches,
  gfenceUpsertBranch,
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

  try {
    const data = await gfenceListBranches();
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load geofence branches" }, { status: 502 });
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

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const data = await gfenceUpsertBranch(body);
    return NextResponse.json({ data }, { status: data.created ? 201 : 200 });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save branch geofence" }, { status: 502 });
  }
}
