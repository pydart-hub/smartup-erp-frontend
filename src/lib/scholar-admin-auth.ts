import crypto from "crypto";

function getAdminSecret(): string {
  const secret = (process.env.SCHOLAR_ADMIN_SECRET || process.env.NEXTAUTH_SECRET || "").trim();
  if (!secret) {
    throw new Error("SCHOLAR_ADMIN_SECRET or NEXTAUTH_SECRET must be configured.");
  }
  return secret;
}

export function generateAdminToken(): string {
  const timestamp = Date.now().toString();
  const signature = crypto
    .createHmac("sha256", getAdminSecret())
    .update(`scholar-admin-${timestamp}`)
    .digest("hex");
  return `${timestamp}.${signature}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [timestamp, signature] = parts;
  if (!timestamp || !signature) return false;

  // Max age: 12 hours
  const tokenAge = Date.now() - parseInt(timestamp, 10);
  if (isNaN(tokenAge) || tokenAge < 0 || tokenAge > 12 * 60 * 60 * 1000) {
    return false;
  }

  let secret: string;
  try {
    secret = getAdminSecret();
  } catch {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`scholar-admin-${timestamp}`)
    .digest("hex");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length) return false;
  try {
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}
