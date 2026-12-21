"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MapPin, RefreshCw, ShieldCheck, ExternalLink, Clock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getGfenceAttendance, getGfenceHealth } from "@/lib/api/gfence";

interface GfenceBranchPanelProps {
  selectedDate: string;
}

export function GfenceBranchPanel({ selectedDate }: GfenceBranchPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const { data: health } = useQuery({
    queryKey: ["gfence-health"],
    queryFn: getGfenceHealth,
    staleTime: 60_000,
    retry: false,
  });

  const {
    data: attData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["gfence-attendance", selectedDate],
    queryFn: () => getGfenceAttendance({ from: selectedDate, to: selectedDate, limit: 100 }),
    enabled: expanded,
    retry: false,
  });

  const records = attData?.records ?? [];

  return (
    <Card className="border-primary/20 bg-brand-wash/40">
      <CardContent className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-text-primary">
              G-Fence Geofence Check-Ins
            </span>
            {health?.ok ? (
              <Badge variant="success" className="text-[10px]">
                <ShieldCheck className="h-3 w-3 mr-1" />
                {health.serviceBindingActive ? "Service Binding" : "Connected"} ({health.workspaceSlug})
              </Badge>
            ) : (
              <Badge variant="default" className="text-[10px]">
                Staging Standby
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/branch-manager/employees/geofence"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
            >
              Manage Geofence <ExternalLink className="h-3 w-3" />
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "Hide G-Fence Log" : "View G-Fence Log"}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="pt-2 border-t border-border-light space-y-2">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Staging punches on {selectedDate} (Frappe write sync guarded)</span>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <RefreshCw className="h-3 w-3" /> Refresh
              </button>
            </div>

            {isLoading ? (
              <p className="text-xs text-text-secondary">Loading G-Fence check-ins…</p>
            ) : error ? (
              <p className="text-xs text-warning">
                {(error as Error).message}
              </p>
            ) : records.length === 0 ? (
              <p className="text-xs text-text-tertiary">
                No G-Fence punches recorded for {selectedDate} yet.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {records.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-[8px] border border-border-light bg-surface p-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">{r.user.fullName}</p>
                      <p className="text-[11px] text-text-tertiary truncate">
                        {r.branch?.name || r.user.email}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <Badge variant={r.status === "COMPLETED" ? "success" : "warning"} className="text-[10px]">
                        {r.status}
                      </Badge>
                      <p className="text-[10px] text-text-secondary mt-1 inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {r.minutesWorked}m
                        {r.punchInDistanceMeters != null && ` · ${Math.round(r.punchInDistanceMeters)}m`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
