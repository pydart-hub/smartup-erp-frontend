"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, SlidersHorizontal, RefreshCw, MapPin, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  getGfenceRules,
  getGfenceStaff,
  updateGfenceRules,
  updateGfenceStaffAssignment,
  type GfenceAttendanceRules,
  type GfenceBranchRecord,
} from "@/lib/api/gfence";

interface GfenceRulesCardProps {
  branches?: GfenceBranchRecord[];
  erpBranchNames?: string[];
  onFeedback?: (msg: { kind: "ok" | "err"; text: string }) => void;
}

export function GfenceRulesCard({
  branches = [],
  erpBranchNames = [],
  onFeedback,
}: GfenceRulesCardProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<GfenceAttendanceRules | null>(null);
  const [staffFilter, setStaffFilter] = useState("");
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [selectedVisitingBranchIds, setSelectedVisitingBranchIds] = useState<string[]>([]);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["gfence-rules"],
    queryFn: getGfenceRules,
    retry: false,
  });

  const { data: staffRes } = useQuery({
    queryKey: ["gfence-staff-directory"],
    queryFn: () => getGfenceStaff({ limit: 500 }),
    retry: false,
  });

  const allStaff = useMemo(() => staffRes?.staff ?? [], [staffRes?.staff]);

  const unconfiguredErpBranches = useMemo(() => {
    const configuredLower = new Set(branches.map((b) => b.name.trim().toLowerCase()));
    return erpBranchNames.filter((name) => {
      const n = name.trim();
      return n && n !== "Smart Up" && !configuredLower.has(n.toLowerCase());
    });
  }, [branches, erpBranchNames]);

  const filteredStaff = useMemo(() => {
    const q = staffFilter.trim().toLowerCase();
    const list = allStaff.filter((s) => s.isActive);
    if (!q) return list;
    return list.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.branch?.name || "").toLowerCase().includes(q),
    );
  }, [allStaff, staffFilter]);

  const staffWithVisiting = useMemo(
    () => allStaff.filter((s) => (s.visitingBranches?.length ?? 0) > 0),
    [allStaff],
  );

  // If exactly one staff member is selected, determine their Main Branch to prevent redundant Main=Visiting
  const singleSelectedStaff = useMemo(() => {
    if (selectedStaffIds.length !== 1) return null;
    return allStaff.find((s) => s.id === selectedStaffIds[0]) ?? null;
  }, [selectedStaffIds, allStaff]);

  const availableVisitingBranches = useMemo(() => {
    if (!singleSelectedStaff?.branchId) return branches;
    return branches.filter((b) => b.id !== singleSelectedStaff.branchId);
  }, [branches, singleSelectedStaff]);

  const toggleStaffSelection = (staffId: string) => {
    setSelectedStaffIds((prev) => {
      const next = prev.includes(staffId)
        ? prev.filter((id) => id !== staffId)
        : [...prev, staffId];
      if (next.length === 1) {
        const target = allStaff.find((s) => s.id === next[0]);
        const currentIds =
          target?.visitingBranchIds ??
          target?.visitingBranches?.map((vb) => vb.id) ??
          [];
        setSelectedVisitingBranchIds(currentIds);
      }
      return next;
    });
  };

  const applyVisitingMut = useMutation({
    mutationFn: async () => {
      if (selectedStaffIds.length === 0) {
        throw new Error("Select at least one staff member to assign visiting branches.");
      }
      const selectedStaff = allStaff.filter((s) => selectedStaffIds.includes(s.id));
      await Promise.all(
        selectedStaff.map((s) =>
          updateGfenceStaffAssignment({
            userId: s.id,
            visitingBranchIds: selectedVisitingBranchIds.filter((bId) => bId !== s.branchId),
          }),
        ),
      );
      return selectedStaff.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["gfence-staff-directory"] });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
      onFeedback?.({
        kind: "ok",
        text: `Updated visiting branches for ${count} staff member${count > 1 ? "s" : ""}.`,
      });
    },
    onError: (err) => {
      onFeedback?.({ kind: "err", text: (err as Error).message });
    },
  });

  const clearVisitingMut = useMutation({
    mutationFn: (userId: string) =>
      updateGfenceStaffAssignment({ userId, visitingBranchIds: [] }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["gfence-staff-directory"] });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
      onFeedback?.({
        kind: "ok",
        text: `Cleared visiting branches for ${res.staff.fullName}.`,
      });
    },
    onError: (err) => {
      onFeedback?.({ kind: "err", text: (err as Error).message });
    },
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

              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Location Ping Interval (sec)
                </label>
                <Input
                  type="number"
                  min={5}
                  max={300}
                  value={Math.round((form.locationPingMs || 30_000) / 1000)}
                  onChange={(e) => {
                    const sec = Math.min(300, Math.max(5, Number(e.target.value) || 30));
                    setForm({ ...form, locationPingMs: sec * 1000 });
                  }}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Overtime Grace Window (min)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={240}
                  value={form.overtimeAtBranchMinutes}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      overtimeAtBranchMinutes: Math.min(240, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">
                  Auto Punch-Out Delay (min)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={240}
                  value={form.autoPunchOutAfterMinutes}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      autoPunchOutAfterMinutes: Math.min(240, Math.max(1, Number(e.target.value) || 5)),
                    })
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

            {/* Visiting Branch Selector tied directly to Multi-Branch Punch Policy */}
            {(form.punchBranchPolicy ?? "ASSIGNED_ONLY") === "ANY_TENANT_BRANCH" ? (
              <div className="rounded-[10px] border border-primary/20 bg-primary/5 p-3 text-xs space-y-2">
                <p className="font-medium text-text-primary flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  All Configured Branches Open for Visiting Attendance ({branches.length})
                </p>
                <p className="text-text-secondary">
                  Every synced staff member can punch in at any branch geofence below (remember to click{" "}
                  <strong>Save Rules</strong> to apply policy changes):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {branches.map((b) => (
                    <Badge key={b.id} variant="success" className="text-[10px]">
                      {b.name}
                    </Badge>
                  ))}
                  {unconfiguredErpBranches.map((name) => (
                    <Badge key={name} variant="default" className="text-[10px] opacity-60">
                      {name} (Geofence not saved)
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-[10px] border border-border-light bg-app-bg p-3.5 text-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-text-primary flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      Select Visiting Branches for Staff
                    </p>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      Choose one or more synced staff below, check which Visiting Branches they can punch at, then click{" "}
                      <strong>Save Visiting Branches</strong>.
                    </p>
                  </div>
                  <Badge variant="default" className="text-[10px]">
                    {staffWithVisiting.length} staff with visiting access
                  </Badge>
                </div>

                {allStaff.length === 0 ? (
                  <p className="text-[11px] text-text-tertiary">
                    No staff synced in G-Fence yet. Sync staff in the directory above first, then assign their Visiting Branches here.
                  </p>
                ) : (
                  <div className="grid gap-3 lg:grid-cols-2">
                    {/* Column 1: Pick Staff */}
                    <div className="rounded-[8px] border border-border-light bg-surface p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-text-secondary">
                          1. Select Staff ({selectedStaffIds.length} selected)
                        </span>
                        <div className="flex items-center gap-1.5">
                          {selectedStaffIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStaffIds([]);
                                setSelectedVisitingBranchIds([]);
                              }}
                              className="text-[11px] text-text-secondary hover:text-text-primary"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="relative">
                        <Search className="h-3 w-3 text-text-tertiary absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={staffFilter}
                          onChange={(e) => setStaffFilter(e.target.value)}
                          placeholder="Filter by staff name or branch…"
                          className="w-full h-8 pl-7 pr-2.5 rounded-[6px] border border-border-input bg-app-bg text-xs text-text-primary"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                        {filteredStaff.map((s) => {
                          const checked = selectedStaffIds.includes(s.id);
                          const visitingCount = s.visitingBranches?.length ?? 0;
                          return (
                            <label
                              key={s.id}
                              className={`flex items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 cursor-pointer border text-xs ${
                                checked
                                  ? "border-primary bg-primary/10 text-text-primary font-medium"
                                  : "border-transparent hover:bg-app-bg text-text-secondary"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleStaffSelection(s.id)}
                                  className="h-3.5 w-3.5 rounded accent-primary flex-shrink-0"
                                />
                                <span className="truncate">{s.fullName}</span>
                              </div>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <span className="text-[10px] text-text-tertiary truncate max-w-[110px]">
                                  {s.branch?.name || "Unassigned"}
                                </span>
                                {visitingCount > 0 && (
                                  <Badge variant="warning" className="text-[9px]">
                                    +{visitingCount}
                                  </Badge>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Column 2: Pick Visiting Branches */}
                    <div className="rounded-[8px] border border-border-light bg-surface p-2.5 flex flex-col justify-between gap-2.5">
                      <div className="space-y-2">
                        <span className="font-medium text-text-secondary block">
                          2. Select Visiting Branches
                          {singleSelectedStaff?.branch?.name
                            ? ` (Main: ${singleSelectedStaff.branch.name})`
                            : ""}
                        </span>

                        {availableVisitingBranches.length === 0 && unconfiguredErpBranches.length === 0 ? (
                          <p className="text-[11px] text-text-tertiary">
                            Configure at least two branch geofences above to assign visiting branches.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {availableVisitingBranches.map((b) => {
                              const checked = selectedVisitingBranchIds.includes(b.id);
                              return (
                                <label
                                  key={b.id}
                                  className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                                    checked
                                      ? "border-primary bg-primary/10 text-primary font-medium"
                                      : "border-border-light bg-app-bg text-text-secondary"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setSelectedVisitingBranchIds((prev) =>
                                        checked
                                          ? prev.filter((id) => id !== b.id)
                                          : [...prev, b.id],
                                      )
                                    }
                                    className="h-3.5 w-3.5 rounded accent-primary"
                                  />
                                  <span>{b.name}</span>
                                </label>
                              );
                            })}

                            {unconfiguredErpBranches.map((name) => (
                              <span
                                key={name}
                                title="Save this branch's geofence coordinates above first before selecting it as a visiting branch"
                                className="inline-flex items-center gap-1 rounded-[8px] border border-dashed border-border-light bg-app-bg/50 px-2.5 py-1.5 text-[11px] text-text-tertiary cursor-not-allowed"
                              >
                                {name} · Save geofence first
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-border-light/60">
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            applyVisitingMut.isPending ||
                            selectedStaffIds.length === 0 ||
                            branches.length === 0
                          }
                          onClick={() => applyVisitingMut.mutate()}
                        >
                          <Save className="h-3.5 w-3.5 mr-1.5" />
                          {applyVisitingMut.isPending
                            ? "Saving..."
                            : `Save Visiting Branches (${selectedStaffIds.length})`}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {staffWithVisiting.length > 0 && (
                  <div className="pt-2 border-t border-border-light/70 space-y-1.5">
                    <p className="text-[11px] font-medium text-text-secondary">
                      Active Visiting Staff Assignments ({staffWithVisiting.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {staffWithVisiting.map((s) => (
                        <div
                          key={s.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border-light bg-surface px-2.5 py-1 text-[11px]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStaffIds([s.id]);
                              setSelectedVisitingBranchIds(
                                s.visitingBranchIds ??
                                  s.visitingBranches?.map((vb) => vb.id) ??
                                  [],
                              );
                            }}
                            className="font-medium text-text-primary hover:text-primary"
                            title="Click to edit visiting branches"
                          >
                            {s.fullName}
                          </button>
                          <span className="text-text-tertiary">
                            ({s.branch?.code || s.branch?.name || "No Main"}) →{" "}
                            {(s.visitingBranches ?? [])
                              .map((vb) => vb.code || vb.name)
                              .join(", ")}
                          </span>
                          <button
                            type="button"
                            disabled={clearVisitingMut.isPending}
                            onClick={() => clearVisitingMut.mutate(s.id)}
                            className="text-text-tertiary hover:text-error"
                            title="Remove all visiting branches"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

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
