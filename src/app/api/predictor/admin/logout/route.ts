import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PREDICTOR_SESSION_COOKIE } from "@/lib/predictor/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(PREDICTOR_SESSION_COOKIE);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[predictor/admin/logout] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
