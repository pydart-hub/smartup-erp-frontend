import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const frappeUrl = process.env.NEXT_PUBLIC_FRAPPE_URL;
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 },
      );
    }

    if (frappeUrl) {
      await fetch(`${frappeUrl}/api/method/frappe.core.doctype.user.user.reset_password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: email }),
      });
    }

    return NextResponse.json({
      message: "If this email is registered, a password reset link has been sent.",
    });
  } catch (error: unknown) {
    // Don't reveal if email exists or not (security)
    console.error("Forgot password error:", error);
    return NextResponse.json({
      message: "If this email is registered, a password reset link has been sent.",
    });
  }
}
