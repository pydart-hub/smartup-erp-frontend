import { NextResponse } from "next/server";
import { GfenceClientError, gfenceHealthCheck } from "@/lib/server/gfenceClient";

export async function GET() {
  try {
    const result = await gfenceHealthCheck();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof GfenceClientError) {
      return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: err.status });
    }
    return NextResponse.json({ ok: false, error: "G-Fence health check failed" }, { status: 502 });
  }
}
