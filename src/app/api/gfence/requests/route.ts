import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  getErpSession,
  gfenceListAdminRequests,
  gfenceReviewRequest,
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
    const data = await gfenceListAdminRequests({
      status: sp.get("status") || undefined,
      limit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined,
    });
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load G-Fence requests" }, { status: 502 });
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
    kind?: "leave" | "wfh";
    id?: string;
    status?: "APPROVED" | "REJECTED";
    reviewNote?: string;
  } | null;

  if (
    !body ||
    (body.kind !== "leave" && body.kind !== "wfh") ||
    !body.id ||
    (body.status !== "APPROVED" && body.status !== "REJECTED")
  ) {
    return NextResponse.json({ error: "Invalid request review payload" }, { status: 400 });
  }

  try {
    const data = await gfenceReviewRequest(body.kind, body.id, {
      status: body.status,
      reviewNote: body.reviewNote,
      reviewerId: session.email,
    });
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to review G-Fence request" }, { status: 502 });
  }
}
