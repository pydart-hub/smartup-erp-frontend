/**
 * GET /api/payments/invoice-pdf/[id]?token=<hmac>&exp=<timestamp>
 *
 * Public PDF proxy: serves a Sales Invoice PDF from Frappe, authenticated
 * via a short-lived HMAC-signed URL. This allows Meta's WhatsApp servers
 * to fetch the PDF for document-header template messages.
 *
 * Token = HMAC-SHA256( invoiceId + ":" + exp,  INVOICE_TOKEN_SECRET )
 */

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

function getPdfEnv() {
  return {
    FRAPPE_URL: process.env.NEXT_PUBLIC_FRAPPE_URL,
    API_KEY: process.env.FRAPPE_API_KEY,
    API_SECRET: process.env.FRAPPE_API_SECRET,
    TOKEN_SECRET: process.env.INVOICE_TOKEN_SECRET || "",
  };
}

/** Verify the HMAC token for a given invoice ID. */
function verifyPdfToken(
  invoiceId: string,
  token: string,
  exp: string,
): boolean {
  const { TOKEN_SECRET } = getPdfEnv();
  if (!TOKEN_SECRET || !token || !exp) return false;

  const expNum = parseInt(exp, 10);
  if (isNaN(expNum) || expNum < Math.floor(Date.now() / 1000)) return false;

  const expected = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(`${invoiceId}:${exp}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf-8");
  const tokenBuf = Buffer.from(token, "utf-8");
  if (tokenBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, tokenBuf);
}

/** Generate a signed PDF URL for an invoice or payment entry (1-hour expiry). */
export function generatePdfUrl(docId: string, doctype: "Sales Invoice" | "Payment Entry" = "Sales Invoice"): string {
  const { TOKEN_SECRET } = getPdfEnv();
  let baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://smartuplearning.net";
  // Meta Cloud API servers cannot fetch PDFs from localhost/127.0.0.1 or non-https domains
  if (!baseUrl.startsWith("https://") || baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1")) {
    baseUrl = "https://smartuplearning.net";
  }
  const exp = Math.floor(Date.now() / 1000) + 3600; // 1 hour
  const token = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(`${docId}:${exp}`)
    .digest("hex");

  const dtParam = doctype === "Payment Entry" ? "&doctype=Payment+Entry" : "";
  return `${baseUrl}/api/payments/invoice-pdf/${encodeURIComponent(docId)}?token=${token}&exp=${exp}${dtParam}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { FRAPPE_URL, API_KEY, API_SECRET } = getPdfEnv();
  const { id: docId } = await params;
  const { searchParams } = request.nextUrl;
  const token = searchParams.get("token") || "";
  const exp = searchParams.get("exp") || "";
  const doctype = searchParams.get("doctype") === "Payment Entry" ? "Payment Entry" : "Sales Invoice";

  // Validate HMAC token
  if (!verifyPdfToken(docId, token, exp)) {
    return NextResponse.json(
      { error: "Invalid or expired token" },
      { status: 403 },
    );
  }

  // Fetch PDF from Frappe
  if (!FRAPPE_URL || !API_KEY || !API_SECRET) {
    return NextResponse.json(
      { error: "Server misconfigured" },
      { status: 500 },
    );
  }

  try {
    const printFormatQuery = doctype === "Sales Invoice" ? "&format=SmartUp+Invoice" : "";
    const encodedDt = doctype === "Payment Entry" ? "Payment+Entry" : "Sales+Invoice";
    const url = `${FRAPPE_URL}/api/method/frappe.utils.print_format.download_pdf?doctype=${encodedDt}&name=${encodeURIComponent(docId)}${printFormatQuery}&no_letterhead=1`;
    const res = await fetch(url, {
      headers: { Authorization: `token ${API_KEY}:${API_SECRET}` },
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`[invoice-pdf] Frappe PDF fetch failed for ${docId}: ${res.status}`);
      return NextResponse.json(
        { error: "PDF not found" },
        { status: 404 },
      );
    }

    const arrayBuffer = await res.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${docId}.pdf"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    console.error("[invoice-pdf] Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch PDF" },
      { status: 500 },
    );
  }
}

