"use client";

import { GifLoader } from "@/components/ui/GifLoader";
import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/stores/authStore";
import { ROLE_DASHBOARD_MAP } from "@/lib/utils/constants";

const HR_ADMIN_ROLES = new Set([
  "HR Manager",
  "HR User",
  "Director",
  "Management",
  "Administrator",
  "System Manager",
]);

export default function HRManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { role, activeRole, user, isLoading, isAuthenticated } = useAuthStore();
  const effectiveRole = activeRole ?? role;
  const userRoles = user?.roles ?? [];

  const isAllowed =
    HR_ADMIN_ROLES.has(effectiveRole ?? "") ||
    userRoles.some((r) => HR_ADMIN_ROLES.has(r));

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/auth/login");
      return;
    }
    if (!isAllowed) {
      const dest = ROLE_DASHBOARD_MAP[effectiveRole ?? ""] || "/dashboard/branch-manager";
      router.replace(dest);
    }
  }, [effectiveRole, isAllowed, isAuthenticated, isLoading, router]);

  if (isLoading || !isAllowed) {
    return <GifLoader />;
  }

  return <>{children}</>;
}
