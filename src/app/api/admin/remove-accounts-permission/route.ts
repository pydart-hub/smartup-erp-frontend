import { NextRequest, NextResponse } from "next/server";

const ACCOUNTS_ROLES = ["Accounts User", "Accounts Manager", "Auditor"];
const ACCOUNTS_MODULE = "Accounts";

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

interface UserRoleEntry {
  role: string;
}

interface UserBlockModule {
  module: string;
}

interface UserResult {
  user: string;
  full_name: string;
  roles_removed: string[];
  module_blocked: boolean;
  status: "updated" | "already_clean" | "error";
  message?: string;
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
    const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL!;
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

    const instructorUsers = await getInstructorUsers(FRAPPE_URL, headers, company);

    if (instructorUsers.length === 0) {
      return NextResponse.json({
        message: "No instructor users found.",
        results: [],
        summary: { total: 0, updated: 0, already_clean: 0, errors: 0, roles_removed: 0, modules_blocked: 0 },
      });
    }

    const results: UserResult[] = [];
    let updated = 0;
    let alreadyClean = 0;
    let errors = 0;
    let totalRolesRemoved = 0;
    let totalModulesBlocked = 0;

    for (const instrUser of instructorUsers) {
      const result: UserResult = {
        user: instrUser.user_id,
        full_name: instrUser.full_name,
        roles_removed: [],
        module_blocked: false,
        status: "already_clean",
      };

      try {
        const userRes = await frappeFetchJson<{
          data?: { roles?: UserRoleEntry[]; block_modules?: UserBlockModule[] };
        }>(`${FRAPPE_URL}/api/resource/User/${encodeURIComponent(instrUser.user_id)}`, {
          headers,
        });
        const userData = userRes.data;
        if (!userData) {
          result.status = "error";
          result.message = "User not found";
          errors++;
          results.push(result);
          continue;
        }

        const currentRoles = userData.roles ?? [];
        const currentBlockModules = userData.block_modules ?? [];

        const rolesToRemove = currentRoles.filter((r) => ACCOUNTS_ROLES.includes(r.role));
        const filteredRoles = currentRoles
          .filter((r) => !ACCOUNTS_ROLES.includes(r.role))
          .map((r) => ({ role: r.role }));

        const alreadyBlocked = currentBlockModules.some((m) => m.module === ACCOUNTS_MODULE);
        const updatedBlockModules = alreadyBlocked
          ? currentBlockModules.map((m) => ({ module: m.module }))
          : [...currentBlockModules.map((m) => ({ module: m.module })), { module: ACCOUNTS_MODULE }];

        const needsUpdate = rolesToRemove.length > 0 || !alreadyBlocked;

        if (needsUpdate) {
          await frappeFetchJson(
            `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(instrUser.user_id)}`,
            {
              method: "PUT",
              headers,
              body: JSON.stringify({
                roles: filteredRoles,
                block_modules: updatedBlockModules,
              }),
            },
          );

          result.roles_removed = rolesToRemove.map((r) => r.role);
          result.module_blocked = !alreadyBlocked;
          result.status = "updated";
          updated++;
          totalRolesRemoved += rolesToRemove.length;
          if (!alreadyBlocked) totalModulesBlocked++;
        } else {
          alreadyClean++;
        }
      } catch (err: unknown) {
        result.status = "error";
        result.message = err instanceof Error ? err.message : "Unknown error";
        errors++;
      }

      results.push(result);
    }

    return NextResponse.json({
      message: `Processed ${instructorUsers.length} instructor users. Updated ${updated}, ${alreadyClean} already clean, ${errors} errors. Removed ${totalRolesRemoved} account roles, blocked ${totalModulesBlocked} modules.`,
      results,
      summary: {
        total: instructorUsers.length,
        updated,
        already_clean: alreadyClean,
        errors,
        roles_removed: totalRolesRemoved,
        modules_blocked: totalModulesBlocked,
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("[remove-accounts-permission] Error:", error);
    return NextResponse.json(
      { error: err.message || "Failed to remove accounts permissions" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL!;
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

    const instructorUsers = await getInstructorUsers(FRAPPE_URL, headers, company);

    const usersWithAccounts: {
      user: string;
      full_name: string;
      employee: string;
      accounts_roles: string[];
      accounts_blocked: boolean;
    }[] = [];

    const totalInstructorUsers = instructorUsers.length;
    let withAccountsRoles = 0;
    let withoutModuleBlock = 0;

    for (const instrUser of instructorUsers) {
      try {
        const userParams = new URLSearchParams({
          fields: JSON.stringify(["name", "full_name", "roles", "block_modules"]),
        });
        const userRes = await frappeFetchJson<{
          data?: { roles?: UserRoleEntry[]; block_modules?: UserBlockModule[] };
        }>(
          `${FRAPPE_URL}/api/resource/User/${encodeURIComponent(instrUser.user_id)}?${userParams.toString()}`,
          { headers },
        );
        const userData = userRes.data;
        if (!userData) continue;

        const userRoles = userData.roles ?? [];
        const blockModules = userData.block_modules ?? [];
        const accountsRoles = userRoles
          .filter((r) => ACCOUNTS_ROLES.includes(r.role))
          .map((r) => r.role);
        const isBlocked = blockModules.some((m) => m.module === ACCOUNTS_MODULE);

        if (accountsRoles.length > 0 || !isBlocked) {
          usersWithAccounts.push({
            user: instrUser.user_id,
            full_name: instrUser.full_name,
            employee: instrUser.employee,
            accounts_roles: accountsRoles,
            accounts_blocked: isBlocked,
          });
          if (accountsRoles.length > 0) withAccountsRoles++;
          if (!isBlocked) withoutModuleBlock++;
        }
      } catch {
        // Skip users we can't fetch
      }
    }

    return NextResponse.json({
      total_instructor_users: totalInstructorUsers,
      users_with_accounts_access: usersWithAccounts.length,
      users_with_accounts_roles: withAccountsRoles,
      users_without_module_block: withoutModuleBlock,
      users: usersWithAccounts,
      scoped_company: company || null,
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("[remove-accounts-permission] GET Error:", error);
    return NextResponse.json(
      { error: err.message || "Failed to fetch status" },
      { status: 500 },
    );
  }
}

async function getInstructorUsers(
  frappeUrl: string,
  headers: Record<string, string>,
  company?: string,
): Promise<{ user_id: string; full_name: string; employee: string }[]> {
  const empFilters: string[][] = [["status", "=", "Active"]];
  if (company) empFilters.push(["company", "=", company]);

  const empParams = new URLSearchParams({
    filters: JSON.stringify(empFilters),
    fields: JSON.stringify(["name", "employee_name", "user_id"]),
    limit_page_length: "0",
  });
  const empRes = await frappeFetchJson<{
    data?: Array<{ name: string; employee_name: string; user_id?: string }>;
  }>(`${frappeUrl}/api/resource/Employee?${empParams.toString()}`, { headers });
  const employees = empRes.data ?? [];

  const employeesWithUser = employees.filter((e) => e.user_id);
  if (employeesWithUser.length === 0) return [];

  const instrParams = new URLSearchParams({
    fields: JSON.stringify(["name", "employee"]),
    limit_page_length: "0",
  });
  const instrRes = await frappeFetchJson<{
    data?: Array<{ name: string; employee: string }>;
  }>(`${frappeUrl}/api/resource/Instructor?${instrParams.toString()}`, { headers });
  const instructors = instrRes.data ?? [];
  const instructorEmployeeSet = new Set(instructors.map((i) => i.employee));

  return employeesWithUser
    .filter((e) => instructorEmployeeSet.has(e.name))
    .map((e) => ({
      user_id: e.user_id!,
      full_name: e.employee_name,
      employee: e.name,
    }));
}
