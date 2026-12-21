import { NextRequest, NextResponse } from "next/server";

interface ResultItem {
  employee: string;
  employee_name: string;
  status: "created" | "already_exists" | "role_added" | "error";
  instructor_name?: string;
  message?: string;
}

function getSessionInfo(request: NextRequest) {
  const sessionCookie = request.cookies.get("smartup_session");
  if (!sessionCookie) return null;
  try {
    const sessionData = JSON.parse(
      Buffer.from(sessionCookie.value, "base64").toString(),
    );
    return {
      roles: (sessionData.roles || []) as string[],
      allowedCompanies: (sessionData.allowed_companies || []) as string[],
      defaultCompany: (sessionData.default_company || "") as string,
    };
  } catch {
    return null;
  }
}

async function frappeFetchJson<T = Record<string, unknown>>(
  url: string,
  init: RequestInit,
): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) {
    throw new Error(data?.message || `Frappe HTTP ${res.status}`);
  }
  return data;
}

export async function POST(request: NextRequest) {
  try {
    const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL;
    const FRAPPE_API_KEY = process.env.FRAPPE_API_KEY;
    const FRAPPE_API_SECRET = process.env.FRAPPE_API_SECRET;

    const session = getSessionInfo(request);
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const { roles, allowedCompanies, defaultCompany: sessionDefaultCompany } = session;
    const isAdmin = roles.includes("Administrator");
    const isBranchManager = roles.includes("Branch Manager");

    if (!isAdmin && !isBranchManager) {
      return NextResponse.json(
        { error: "Permission denied. Only Administrator or Branch Manager can perform this action." },
        { status: 403 },
      );
    }

    const headers = {
      Authorization: `token ${FRAPPE_API_KEY}:${FRAPPE_API_SECRET}`,
      "Content-Type": "application/json",
    };

    let company: string | undefined;
    try {
      const body = await request.json();
      company = body.company;
    } catch {
      // No body
    }

    if (!isAdmin) {
      if (!company) {
        company = sessionDefaultCompany || allowedCompanies[0];
      }
      if (company && allowedCompanies.length > 0 && !allowedCompanies.includes(company)) {
        return NextResponse.json(
          { error: `Access denied. You can only manage employees in: ${allowedCompanies.join(", ")}` },
          { status: 403 },
        );
      }
    }

    const empFilters: string[][] = [["status", "=", "Active"]];
    if (company) empFilters.push(["company", "=", company]);

    const empParams = new URLSearchParams({
      filters: JSON.stringify(empFilters),
      fields: JSON.stringify(["name", "employee_name", "user_id", "company", "department"]),
      limit_page_length: "0",
      order_by: "employee_name asc",
    });
    const empRes = await frappeFetchJson<{
      data?: Array<{
        name: string;
        employee_name: string;
        user_id?: string;
        company?: string;
        department?: string;
      }>;
    }>(`${FRAPPE_URL}/api/resource/Employee?${empParams.toString()}`, { headers });
    const employees = empRes.data ?? [];

    if (employees.length === 0) {
      return NextResponse.json({
        message: "No active employees found.",
        results: [],
        summary: { total: 0, created: 0, already_exists: 0, role_added: 0, errors: 0 },
      });
    }

    const instrParams = new URLSearchParams({
      fields: JSON.stringify(["name", "instructor_name", "employee"]),
      limit_page_length: "0",
    });
    const instrRes = await frappeFetchJson<{
      data?: Array<{ name: string; instructor_name: string; employee: string }>;
    }>(`${FRAPPE_URL}/api/resource/Instructor?${instrParams.toString()}`, { headers });
    const existingInstructors = instrRes.data ?? [];
    const existingEmployeeSet = new Set(existingInstructors.map((i) => i.employee));

    const results: ResultItem[] = [];
    let created = 0;
    let alreadyExists = 0;
    let roleAdded = 0;
    let errors = 0;

    for (const emp of employees) {
      const result: ResultItem = {
        employee: emp.name,
        employee_name: emp.employee_name,
        status: "already_exists",
      };

      try {
        if (!existingEmployeeSet.has(emp.name)) {
          const createRes = await frappeFetchJson<{ data?: { name?: string } }>(
            `${FRAPPE_URL}/api/resource/Instructor`,
            {
              method: "POST",
              headers,
              body: JSON.stringify({
                instructor_name: emp.employee_name,
                employee: emp.name,
                department: emp.department || undefined,
              }),
            },
          );
          result.status = "created";
          result.instructor_name = createRes.data?.name;
          created++;
        } else {
          const existing = existingInstructors.find((i) => i.employee === emp.name);
          result.instructor_name = existing?.name;
          alreadyExists++;
        }

        if (emp.user_id) {
          try {
            const userParams = new URLSearchParams({
              fields: JSON.stringify(["name", "roles"]),
            });
            const userRes = await frappeFetchJson<{
              data?: { roles?: Array<{ role: string }> };
            }>(
              `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(emp.user_id)}?${userParams.toString()}`,
              { headers },
            );
            const userRoles = userRes.data?.roles ?? [];
            const hasInstructorRole = userRoles.some((r) => r.role === "Instructor");

            if (!hasInstructorRole) {
              const updatedRoles = [...userRoles.map((r) => ({ role: r.role })), { role: "Instructor" }];
              await frappeFetchJson(
                `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(emp.user_id)}`,
                {
                  method: "PUT",
                  headers,
                  body: JSON.stringify({ roles: updatedRoles }),
                },
              );
              if (result.status !== "created") {
                result.status = "role_added";
              }
              roleAdded++;
            }
          } catch (roleErr) {
            console.warn(`[assign-instructor] Failed to add role for ${emp.user_id}:`, roleErr);
          }
        }
      } catch (err: unknown) {
        result.status = "error";
        result.message = err instanceof Error ? err.message : "Unknown error";
        errors++;
      }

      results.push(result);
    }

    return NextResponse.json({
      message: `Processed ${employees.length} employees. Created ${created} new instructors, ${roleAdded} roles added, ${alreadyExists} already existed, ${errors} errors.`,
      results,
      summary: {
        total: employees.length,
        created,
        already_exists: alreadyExists,
        role_added: roleAdded,
        errors,
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("[assign-instructor-role] Error:", error);
    return NextResponse.json(
      { error: err.message || "Failed to assign instructor roles" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL;
    const FRAPPE_API_KEY = process.env.FRAPPE_API_KEY;
    const FRAPPE_API_SECRET = process.env.FRAPPE_API_SECRET;

    const session = getSessionInfo(request);
    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const { roles, allowedCompanies, defaultCompany: sessionDefaultCompany } = session;
    const isAdmin = roles.includes("Administrator");
    const isBranchManager = roles.includes("Branch Manager");

    if (!isAdmin && !isBranchManager) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    const headers = {
      Authorization: `token ${FRAPPE_API_KEY}:${FRAPPE_API_SECRET}`,
      "Content-Type": "application/json",
    };

    const url = new URL(request.url);
    let company = url.searchParams.get("company") || undefined;

    if (!isAdmin) {
      if (!company) {
        company = sessionDefaultCompany || allowedCompanies[0];
      }
      if (company && allowedCompanies.length > 0 && !allowedCompanies.includes(company)) {
        return NextResponse.json(
          { error: `Access denied. You can only view employees in: ${allowedCompanies.join(", ")}` },
          { status: 403 },
        );
      }
    }

    const empCountFilters: string[][] = [["status", "=", "Active"]];
    if (company) empCountFilters.push(["company", "=", company]);

    const countParams = new URLSearchParams({
      doctype: "Employee",
      filters: JSON.stringify(empCountFilters),
    });
    const instrParams = new URLSearchParams({
      fields: JSON.stringify(["name", "employee"]),
      limit_page_length: "0",
    });

    const [empCountRes, instrCountRes] = await Promise.all([
      frappeFetchJson<{ message?: number }>(
        `${FRAPPE_URL}/api/method/frappe.client.get_count?${countParams.toString()}`,
        { headers },
      ),
      frappeFetchJson<{ data?: Array<{ name: string; employee: string }> }>(
        `${FRAPPE_URL}/api/resource/Instructor?${instrParams.toString()}`,
        { headers },
      ),
    ]);

    const totalEmployees = empCountRes.message ?? 0;

    const empParams = new URLSearchParams({
      filters: JSON.stringify(empCountFilters),
      fields: JSON.stringify(["name", "employee_name", "company", "user_id"]),
      limit_page_length: "0",
    });
    const empRes = await frappeFetchJson<{
      data?: Array<{ name: string; employee_name: string; company: string; user_id?: string }>;
    }>(`${FRAPPE_URL}/api/resource/Employee?${empParams.toString()}`, { headers });
    const allEmployees = empRes.data ?? [];

    const allInstructors = instrCountRes.data ?? [];
    const linkedEmployees = new Set(allInstructors.map((i) => i.employee));
    const scopedEmployeeSet = new Set(allEmployees.map((e) => e.name));
    const scopedInstructorCount = allInstructors.filter((i) => scopedEmployeeSet.has(i.employee)).length;
    const missing = allEmployees.filter((e) => !linkedEmployees.has(e.name));

    return NextResponse.json({
      total_employees: totalEmployees,
      total_instructors: scopedInstructorCount,
      employees_without_instructor: missing.length,
      missing_employees: missing.map((e) => ({
        name: e.name,
        employee_name: e.employee_name,
        company: e.company,
        user_id: e.user_id,
      })),
      scoped_company: company || null,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("[assign-instructor-role] GET Error:", error);
    return NextResponse.json(
      { error: err.message || "Failed to fetch status" },
      { status: 500 },
    );
  }
}
