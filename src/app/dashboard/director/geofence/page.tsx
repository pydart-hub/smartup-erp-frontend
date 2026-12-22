"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { GifLoader } from "@/components/ui/GifLoader";
import { GfenceAdminConsole } from "@/components/attendance/GfenceAdminConsole";
import { useAuthStore } from "@/lib/stores/authStore";
import { ROLE_DASHBOARD_MAP } from "@/lib/utils/constants";

const DIRECTOR_GEOFENCE_ROLES = new Set([
  "Director",
  "Management",
  "HR Manager",
  "HR User",
  "Administrator",
  "System Manager",
]);

export default function DirectorGeofenceSetupPage() {
  const router = useRouter();
  const { role, activeRole, user, isLoading, isAuthenticated } = useAuthStore();
  const effectiveRole = activeRole ?? role;
  const userRoles = user?.roles ?? [];

  const isAllowed =
    DIRECTOR_GEOFENCE_ROLES.has(effectiveRole ?? "") ||
    userRoles.some((r) => DIRECTOR_GEOFENCE_ROLES.has(r));

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/auth/login");
      return;
    }
    if (!isAllowed) {
      router.replace(ROLE_DASHBOARD_MAP[effectiveRole ?? ""] || "/dashboard/branch-manager");
    }
  }, [effectiveRole, isAllowed, isAuthenticated, isLoading, router]);

  if (isLoading || !isAllowed) {
    return <GifLoader />;
  }

  return <GfenceAdminConsole />;
}
