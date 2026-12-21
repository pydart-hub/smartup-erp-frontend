import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const frappeUrl = process.env.NEXT_PUBLIC_FRAPPE_URL;
    const sessionCookie = request.cookies.get("smartup_session");

    if (sessionCookie && frappeUrl) {
      try {
        const sessionData = JSON.parse(
          Buffer.from(sessionCookie.value, "base64").toString(),
        );
        if (sessionData.api_key && sessionData.api_secret) {
          await fetch(`${frappeUrl}/api/method/logout`, {
            method: "POST",
            headers: {
              Authorization: `token ${sessionData.api_key}:${sessionData.api_secret}`,
            },
          });
        }
      } catch {
        // Frappe logout failed — still clear local session
      }
    }

    const response = NextResponse.json({ message: "Logged out successfully" });

    response.cookies.set("smartup_session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json({ message: "Logged out" });
  }
}
