import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  canUseStaffPunch,
  getErpSession,
  gfenceExchangeStaffSession,
  gfenceFetch,
  isFrappeCheckinSyncEnabled,
} from "@/lib/server/gfenceClient";

const VALID_ACTIONS = new Set([
  "punch-in",
  "punch-out",
  "break-start",
  "break-end",
  "location-ping",
]);

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canUseStaffPunch(session.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const exchanged = await gfenceExchangeStaffSession({
      email: session.email,
      fullName: session.fullName,
      branchName:
        session.defaultCompany && session.defaultCompany !== "Smart Up"
          ? session.defaultCompany
          : undefined,
    });
    const status = await gfenceFetch("/api/v1/staff/attendance/status", {
      bearerToken: exchanged.accessToken,
    });
    return NextResponse.json({
      data: status,
      frappeSyncEnabled: await isFrappeCheckinSyncEnabled(),
    });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to fetch punch status" }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canUseStaffPunch(session.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    action?: string;
    lat?: number;
    lng?: number;
    accuracyMeters?: number;
    isLocationEnabled?: boolean;
    branchId?: string;
    repunchReason?: string;
    verificationMethod?: "GEOFENCE_TAP" | "FACE" | "FACE_PHOTO" | "PIN";
    pin?: string;
    faceImageBase64?: string;
    faceDescriptor?: number[];
  } | null;

  if (!body?.action || !VALID_ACTIONS.has(body.action)) {
    return NextResponse.json({ error: "Invalid punch action" }, { status: 400 });
  }
  const isPing = body.action === "location-ping";
  if (!isPing && (!Number.isFinite(body.lat) || !Number.isFinite(body.lng))) {
    return NextResponse.json({ error: "Valid numeric lat and lng are required" }, { status: 400 });
  }

  try {
    const exchanged = await gfenceExchangeStaffSession({
      email: session.email,
      fullName: session.fullName,
      branchName:
        session.defaultCompany && session.defaultCompany !== "Smart Up"
          ? session.defaultCompany
          : undefined,
    });

    const { action, ...punchPayload } = body;
    const result = await gfenceFetch(`/api/v1/staff/attendance/${action}`, {
      method: "POST",
      body: punchPayload,
      bearerToken: exchanged.accessToken,
    });

    const frappeSyncEnabled = await isFrappeCheckinSyncEnabled();

    return NextResponse.json({
      data: result,
      frappeSync: frappeSyncEnabled ? "eligible" : "skipped_staging_guard",
    });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to submit punch" }, { status: 502 });
  }
}
