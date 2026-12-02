import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  PREDICTOR_SESSION_COOKIE,
  getPredictorAdminCredentials,
} from "@/lib/predictor/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;
    const creds = getPredictorAdminCredentials();

    if (username !== creds.username || password !== creds.password) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const cookieStore = await cookies();
    cookieStore.set(PREDICTOR_SESSION_COOKIE, creds.sessionValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 8, // 8 hours
      path: "/",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[predictor/admin/login] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
