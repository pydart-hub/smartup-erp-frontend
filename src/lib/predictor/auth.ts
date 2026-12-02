import { cookies } from "next/headers";

export const PREDICTOR_SESSION_COOKIE = "predictor-admin-session";

export function getPredictorAdminCredentials() {
  return {
    username: process.env.PREDICTOR_ADMIN_USERNAME || "admin@SmartUp",
    password: process.env.PREDICTOR_ADMIN_PASSWORD || "admin@SmartUp!",
    sessionValue: process.env.PREDICTOR_SESSION_SECRET || "smartup-predictor-admin-2024",
  };
}

export async function isPredictorAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get(PREDICTOR_SESSION_COOKIE);
  const { sessionValue } = getPredictorAdminCredentials();
  return Boolean(session && session.value === sessionValue);
}
