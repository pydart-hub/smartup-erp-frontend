import { NextRequest, NextResponse } from "next/server";
import {
  GfenceClientError,
  canUseStaffPunch,
  getErpSession,
  gfenceExchangeStaffSession,
  gfenceFetch,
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
    const exchanged = await gfenceExchangeStaffSession({
      email: session.email,
      fullName: session.fullName,
      branchName: session.defaultCompany || undefined,
    });

    const [leaveRes, summaryRes, wfhRes] = await Promise.all([
      gfenceFetch<{ requests: Array<Record<string, unknown>> }>("/api/v1/staff/leave", {
        bearerToken: exchanged.accessToken,
      }),
      gfenceFetch<Record<string, unknown>>("/api/v1/staff/leave/summary", {
        bearerToken: exchanged.accessToken,
      }),
      gfenceFetch<{ requests: Array<Record<string, unknown>> }>("/api/v1/staff/wfh", {
        bearerToken: exchanged.accessToken,
      }),
    ]);

    return NextResponse.json({
      data: {
        leaveRequests: leaveRes.requests ?? [],
        summary: summaryRes ?? null,
        wfhRequests: wfhRes.requests ?? [],
      },
    });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load leave and WFH requests" }, { status: 502 });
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
    kind?: "leave" | "wfh";
    leaveDate?: string;
    toDate?: string;
    dutyStartTime?: string;
    dutyEndTime?: string;
    leaveType?: "PAID" | "CASUAL" | "MEDICAL" | "LOP" | "COMP_OFF";
    isHalfDay?: boolean;
    halfDaySlot?: "FIRST_HALF" | "SECOND_HALF";
    wfhDate?: string;
    type?: "WFH" | "FIELD_WORK";
    wfhLatitude?: number;
    wfhLongitude?: number;
    reason?: string;
  } | null;

  if (!body || (body.kind !== "leave" && body.kind !== "wfh")) {
    return NextResponse.json({ error: "Request kind (leave | wfh) is required" }, { status: 400 });
  }

  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  if (body.kind === "leave" && (!body.leaveDate || !dateRe.test(body.leaveDate))) {
    return NextResponse.json({ error: "Valid leaveDate (YYYY-MM-DD) is required" }, { status: 400 });
  }
  if (body.kind === "wfh" && (!body.wfhDate || !dateRe.test(body.wfhDate))) {
    return NextResponse.json({ error: "Valid wfhDate (YYYY-MM-DD) is required" }, { status: 400 });
  }

  try {
    const branchName =
      session.defaultCompany && session.defaultCompany !== "Smart Up"
        ? session.defaultCompany
        : undefined;
    const exchanged = await gfenceExchangeStaffSession({
      email: session.email,
      fullName: session.fullName,
      branchName,
    });

    if (body.kind === "leave") {
      const result = await gfenceFetch("/api/v1/staff/leave", {
        method: "POST",
        bearerToken: exchanged.accessToken,
        body: {
          leaveDate: body.leaveDate,
          toDate: body.toDate || undefined,
          dutyStartTime: body.dutyStartTime || "09:00",
          dutyEndTime: body.dutyEndTime || "18:00",
          leaveType: body.leaveType || "PAID",
          isHalfDay: Boolean(body.isHalfDay),
          halfDaySlot: body.isHalfDay ? body.halfDaySlot || "FIRST_HALF" : undefined,
          reason: body.reason || undefined,
        },
      });
      return NextResponse.json({ data: result }, { status: 201 });
    }

    const result = await gfenceFetch("/api/v1/staff/wfh", {
      method: "POST",
      bearerToken: exchanged.accessToken,
      body: {
        wfhDate: body.wfhDate,
        type: body.type || "WFH",
        wfhLatitude: body.wfhLatitude,
        wfhLongitude: body.wfhLongitude,
        reason: body.reason || undefined,
      },
    });
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to submit request" }, { status: 502 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = getErpSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canUseStaffPunch(session.roles)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    kind?: "leave" | "wfh";
    id?: string;
  } | null;

  if (!body?.id || (body.kind !== "leave" && body.kind !== "wfh")) {
    return NextResponse.json({ error: "Valid kind and id are required" }, { status: 400 });
  }

  try {
    const exchanged = await gfenceExchangeStaffSession({
      email: session.email,
      fullName: session.fullName,
      branchName: session.defaultCompany || undefined,
    });

    if (body.kind === "leave") {
      const result = await gfenceFetch(`/api/v1/staff/leave/${encodeURIComponent(body.id)}/cancel`, {
        method: "PATCH",
        bearerToken: exchanged.accessToken,
      });
      return NextResponse.json({ data: result });
    }

    const result = await gfenceFetch(`/api/v1/staff/wfh/${encodeURIComponent(body.id)}`, {
      method: "DELETE",
      bearerToken: exchanged.accessToken,
    });
    return NextResponse.json({ data: result });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to cancel request" }, { status: 502 });
  }
}
