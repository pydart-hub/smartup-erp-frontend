"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, SlidersHorizontal, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  getGfenceRules,
  updateGfenceRules,
  type GfenceAttendanceRules,
} from "@/lib/api/gfence";

interface GfenceRulesCardProps {
  onFeedback?: (msg: { kind: "ok" | "err"; text: string }) => void;
}

export function GfenceRulesCard({ onFeedback }: GfenceRulesCardProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<GfenceAttendanceRules | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["gfence-rules"],
    queryFn: getGfenceRules,
    retry: false,
  });

  useEffect(() => {
    if (data?.rules) {
      setForm(data.rules);
    }
  }, [data?.rules]);

  const saveMut = useMutation({
    mutationFn: () => {
      if (!form) throw new Error("Rules are still loading.");
      if (form.punchToleranceMeters < 10) {
        throw new Error("Punch tolerance must be at least 10 meters.");
      }
      if (form.maxGpsAccuracyMeters != null && form.maxGpsAccuracyMeters < 10) {
        throw new Error("Max GPS accuracy must be at least 10 meters.");
      }
      return updateGfenceRules(form);
    },
    onSuccess: (res) => {
      setForm(res.rules);
      queryClient.invalidateQueries({ queryKey: ["gfence-rules"] });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
      onFeedback?.({ kind: "ok", text: "Saved G-Fence geofence & attendance rules." });
    },
    onError: (err) => {
      onFeedback?.({ kind: "err", text: (err as Error).message });
    },
  });

  const toggle = (key: keyof GfenceAttendanceRules) => {
    if (!form) return;
    setForm({ ...form, [key]: !form[key] });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-base flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          Geofence & Attendance Rules
        </CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading || !form ? (
          <p className="text-xs text-text-secondary">Loading G-Fence policy rules…</p>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Punch Tolerance (meters)
                </label>
                <Input
                  type="number"
                  min={10}
                  max={5000}
                  value={form.punchToleranceMeters}
                  onChange={(e) =>
                    setForm({ ...form, punchToleranceMeters: Number(e.target.value) || 50 })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Max GPS Accuracy Limit (meters)
                </label>
                <Input
                  type="number"
                  min={10}
                  max={5000}
                  value={form.maxGpsAccuracyMeters ?? 250}
                  onChange={(e) =>
                    setForm({ ...form, maxGpsAccuracyMeters: Number(e.target.value) || 250 })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Paid Away Allowance (min/day)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={240}
                  value={form.paidAwayMinutesPerDay}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paidAwayMinutesPerDay: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">Shift Start</label>
                <Input
                  type="time"
                  value={form.operatingStart}
                  onChange={(e) => setForm({ ...form, operatingStart: e.target.value })}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">Shift End</label>
                <Input
                  type="time"
                  value={form.operatingEnd}
                  onChange={(e) => setForm({ ...form, operatingEnd: e.target.value })}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Late Grace (minutes)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={180}
                  value={form.lateGraceMinutes}
                  onChange={(e) =>
                    setForm({ ...form, lateGraceMinutes: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="mt-1"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="text-xs font-medium text-text-secondary">
                  Multi-Branch Punch Policy
                </label>
                <select
                  value={form.punchBranchPolicy ?? "ASSIGNED_ONLY"}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      punchBranchPolicy: e.target.value as "ASSIGNED_ONLY" | "ANY_TENANT_BRANCH",
                    })
                  }
                  className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-xs text-text-primary"
                >
                  <option value="ASSIGNED_ONLY">
                    Assigned Branches Only (Staff can punch at their Main Branch + Visiting Branches)
                  </option>
                  <option value="ANY_TENANT_BRANCH">
                    Any Configured Organization Branch (Staff can punch at any SmartUp branch geofence)
                  </option>
                </select>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs pt-1">
              {(
                [
                  ["locationTrackingEnabled", "Live Location Tracking (pings)"],
                  ["punchOutInsideGeofence", "Require Branch Geofence to Punch Out"],
                  ["allowRepunchSameDay", "Allow Same-Day Re-Punch"],
                  ["manualBreaksEnabled", "Allow Manual Breaks"],
                  ["overtimeEnabled", "Enable Post-Shift Overtime"],
                  ["autoPunchOutEnabled", "Auto Punch-Out Away Post-Shift"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 rounded-[8px] border border-border-light bg-app-bg px-3 py-2 cursor-pointer text-text-primary"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form[key])}
                    onChange={() => toggle(key)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => saveMut.mutate()}
                disabled={saveMut.isPending}
              >
                <Save className="h-4 w-4 mr-1.5" />
                {saveMut.isPending ? "Saving..." : "Save Rules"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
