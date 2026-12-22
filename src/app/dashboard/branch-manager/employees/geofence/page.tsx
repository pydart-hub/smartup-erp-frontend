"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { GifLoader } from "@/components/ui/GifLoader";
import { useAuthStore } from "@/lib/stores/authStore";

const ADMIN_ROLES = new Set(["HR Manager", "HR User", "Director", "Management", "Administrator", "System Manager"]);

export default function DeprecatedBranchManagerGeofenceRedirect() {
  const router = useRouter();
  const { user, activeRole, role, isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;
    const roles = user?.roles ?? [];
    const isAdmin = ADMIN_ROLES.has(activeRole ?? role ?? "") || roles.some((r) => ADMIN_ROLES.has(r));
    router.replace(isAdmin ? "/dashboard/hr-manager/geofence" : "/dashboard/branch-manager/punch");
  }, [activeRole, isLoading, role, router, user]);

  return <GifLoader />;
}
