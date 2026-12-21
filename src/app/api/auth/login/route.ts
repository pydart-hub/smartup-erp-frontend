import { NextRequest, NextResponse } from "next/server";
import { getSalesUserBranches } from "@/lib/utils/constants";

async function frappeFetchJson<T = Record<string, unknown>>(
  url: string,
  init: RequestInit,
): Promise<{ status: number; data: T }> {
  const res = await fetch(url, { ...init, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as T;
  if (!res.ok) {
    const err = new Error(`Frappe HTTP ${res.status}`) as Error & {
      status?: number;
      data?: T;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return { status: res.status, data };
}

export async function POST(request: NextRequest) {
  try {
    const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL;
    const FRAPPE_API_KEY = process.env.FRAPPE_API_KEY;
    const FRAPPE_API_SECRET = process.env.FRAPPE_API_SECRET;

    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 },
      );
    }

    // 1. Verify credentials — Frappe returns 401 if wrong
    await frappeFetchJson(`${FRAPPE_URL}/api/method/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usr: email, pwd: password }),
    });

    // 2. Use server admin token to fetch full User document
    const adminAuth = `token ${FRAPPE_API_KEY}:${FRAPPE_API_SECRET}`;
    const adminHeaders = {
      Authorization: adminAuth,
      "Content-Type": "application/json",
    };

    const userResponse = await frappeFetchJson<{ data?: Record<string, unknown> }>(
      `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(email)}`,
      { headers: adminHeaders },
    );

    const userData = userResponse.data?.data as
      | {
          name?: string;
          email?: string;
          full_name?: string;
          user_image?: string;
          role_profile_name?: string;
          api_key?: string;
          roles?: Array<{ role: string; name?: string }>;
        }
      | undefined;
    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // 3. Extract roles from the User doc's roles child table
    const roles = (userData.roles || []).map((r) => r.role);

    // 4. Generate fresh API key/secret for this user via admin token.
    let apiKey = "";
    let apiSecret = "";
    try {
      const keysRes = await fetch(
        `${FRAPPE_URL}/api/method/frappe.core.doctype.user.user.generate_keys?user=${encodeURIComponent(email)}`,
        {
          method: "POST",
          headers: adminHeaders,
          cache: "no-store",
        },
      );
      if (!keysRes.ok) {
        throw new Error(`generate_keys returned ${keysRes.status}`);
      }
      const keysData = (await keysRes.json()) as { message?: { api_secret?: string } };
      apiSecret = keysData?.message?.api_secret || "";

      const qs = new URLSearchParams({ fields: JSON.stringify(["api_key"]) });
      const keyRefetch = await frappeFetchJson<{ data?: { api_key?: string } }>(
        `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(email)}?${qs.toString()}`,
        { headers: adminHeaders },
      );
      apiKey = keyRefetch.data?.data?.api_key || userData.api_key || "";
    } catch (keyErr) {
      console.warn("[login] generate_keys failed for", email, keyErr);
      apiKey = userData.api_key || "";
    }

    // 5. Fetch User Permission -> Company to know which branches this user can access
    let allowedCompanies: string[] = [];
    let defaultCompany = "";
    let allowedBatches: string[] = [];
    let defaultBatch = "";
    let mentorProfile = "";
    try {
      const upParams = new URLSearchParams({
        filters: JSON.stringify([
          ["user", "=", email],
          ["allow", "in", ["Company", "Student Batch Name"]],
        ]),
        fields: JSON.stringify(["allow", "for_value", "is_default"]),
        limit_page_length: "50",
      });
      const upResponse = await frappeFetchJson<{
        data?: Array<{ allow: string; for_value: string; is_default: number }>;
      }>(`${FRAPPE_URL}/api/resource/User Permission?${upParams.toString()}`, {
        headers: adminHeaders,
      });
      const perms = upResponse.data?.data ?? [];

      const companyPerms = perms.filter((p) => p.allow === "Company");
      allowedCompanies = companyPerms.map((p) => p.for_value);
      defaultCompany =
        companyPerms.find((p) => p.is_default === 1)?.for_value ??
        allowedCompanies[0] ??
        "";

      const batchPerms = perms.filter((p) => p.allow === "Student Batch Name");
      allowedBatches = batchPerms.map((p) => p.for_value);
      defaultBatch =
        batchPerms.find((p) => p.is_default === 1)?.for_value ??
        allowedBatches[0] ??
        "";
    } catch (upErr) {
      console.warn("[login] Failed to fetch User Permissions:", upErr);
    }

    // Override allowed branches for specific Sales Users
    if (roles.includes("Sales User")) {
      const mappedBranches = getSalesUserBranches(email);
      if (mappedBranches.length > 0) {
        allowedCompanies = mappedBranches;
        if (!defaultCompany || !mappedBranches.includes(defaultCompany)) {
          defaultCompany = mappedBranches[0];
        }
      }
    }

    // 6. Detect if user is an Instructor
    let instructorName = "";
    let instructorDisplayName = "";
    try {
      const empParams = new URLSearchParams({
        filters: JSON.stringify([["user_id", "=", email]]),
        fields: JSON.stringify(["name", "employee_name"]),
        limit_page_length: "1",
      });
      const empRes = await frappeFetchJson<{
        data?: Array<{ name: string; employee_name?: string }>;
      }>(`${FRAPPE_URL}/api/resource/Employee?${empParams.toString()}`, {
        headers: adminHeaders,
      });
      const empData = empRes.data?.data?.[0];
      if (empData) {
        const instrParams = new URLSearchParams({
          filters: JSON.stringify([["employee", "=", empData.name]]),
          fields: JSON.stringify(["name", "instructor_name"]),
          limit_page_length: "1",
        });
        const instrRes = await frappeFetchJson<{
          data?: Array<{ name: string; instructor_name?: string }>;
        }>(`${FRAPPE_URL}/api/resource/Instructor?${instrParams.toString()}`, {
          headers: adminHeaders,
        });
        const instrData = instrRes.data?.data?.[0];
        if (instrData) {
          instructorName = instrData.name;
          instructorDisplayName = instrData.instructor_name || empData.employee_name || "";

          if (!roles.includes("Academics User")) {
            try {
              const existingRoleRows = (userData.roles || []).map((r) => ({
                role: r.role,
                ...(r.name ? { name: r.name } : {}),
              }));
              existingRoleRows.push({ role: "Academics User" });
              await frappeFetchJson(
                `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(email)}`,
                {
                  method: "PUT",
                  headers: adminHeaders,
                  body: JSON.stringify({ roles: existingRoleRows }),
                },
              );
              roles.push("Academics User");
              console.log(`[login] Added "Academics User" role to instructor ${email}`);
            } catch (roleErr) {
              console.warn(`[login] Could not add Academics User role to ${email}:`, roleErr);
            }
          }
        }
      }
    } catch (instrErr) {
      console.warn("[login] Instructor detection failed:", instrErr);
    }

    try {
      const mentorParams = new URLSearchParams({
        filters: JSON.stringify([
          ["user_id", "=", email],
          ["status", "=", "Active"],
        ]),
        fields: JSON.stringify(["name"]),
        limit_page_length: "1",
      });
      const mentorRes = await frappeFetchJson<{ data?: Array<{ name?: string }> }>(
        `${FRAPPE_URL}/api/resource/Mentor Profile?${mentorParams.toString()}`,
        { headers: adminHeaders },
      );
      mentorProfile = mentorRes.data?.data?.[0]?.name || "";
    } catch (mentorErr) {
      console.warn("[login] Mentor detection failed:", mentorErr);
    }

    const user = {
      name: userData.name,
      email: userData.email,
      full_name: userData.full_name,
      user_image: userData.user_image,
      role_profile_name: userData.role_profile_name,
      roles,
      api_key: apiKey,
      allowed_companies: allowedCompanies,
      default_company: defaultCompany,
      instructor_name: instructorName || undefined,
      instructor_display_name: instructorDisplayName || undefined,
      allowed_batches: allowedBatches.length > 0 ? allowedBatches : undefined,
      default_batch: defaultBatch || undefined,
      mentor_profile: mentorProfile || undefined,
    };

    const response = NextResponse.json({ user, message: "Login successful" });

    const sessionData = JSON.stringify({
      email: user.email,
      api_key: apiKey,
      api_secret: apiSecret,
      roles,
      full_name: user.full_name,
      allowed_companies: allowedCompanies,
      default_company: defaultCompany,
      instructor_name: instructorName || undefined,
      instructor_display_name: instructorDisplayName || undefined,
      allowed_batches: allowedBatches.length > 0 ? allowedBatches : undefined,
      default_batch: defaultBatch || undefined,
      mentor_profile: mentorProfile || undefined,
    });

    response.cookies.set("smartup_session", Buffer.from(sessionData).toString("base64"), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: unknown) {
    const fetchError = error as { status?: number };
    if (fetchError.status === 401) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "An error occurred during login" },
      { status: 500 },
    );
  }
}
