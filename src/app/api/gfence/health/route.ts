import { NextRequest, NextResponse } from "next/server";
import { GfenceClientError, getErpSession, gfenceHealthCheck } from "@/lib/server/gfenceClient";

export async function GET(request: NextRequest) {
  const session = getErpSession(request);
  try {
    const result = await gfenceHealthCheck();
    if (!session) {
      return NextResponse.json({
        ok: true,
        gfence: { status: result.gfence?.status ?? "ok" },
      });
    }
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json(
        { ok: false, code: err.code, error: session ? err.message : "G-Fence health check failed" },
        { status: err.status },
      );
    }
    return NextResponse.json({ ok: false, error: "G-Fence health check failed" }, { status: 502 });
  }
}
