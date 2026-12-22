"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  RefreshCw,
  Users,
  CheckCircle,
  AlertTriangle,
  Save,
  LocateFixed,
  Calendar,
} from "lucide-react";
import { BreadcrumbNav } from "@/components/layout/BreadcrumbNav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { getAllBranches } from "@/lib/api/director";
import { getEmployees } from "@/lib/api/employees";
import {
  getGfenceAttendance,
  getGfenceBranches,
  getGfenceHealth,
  saveGfenceBranch,
  syncGfenceStaff,
} from "@/lib/api/gfence";

export function GfenceAdminConsole() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [selectedErpBranch, setSelectedErpBranch] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [lat, setLat] = useState("9.9675");
  const [lng, setLng] = useState("76.2981");
  const [radiusMeters, setRadiusMeters] = useState("150");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const { data: health } = useQuery({
    queryKey: ["gfence-health"],
    queryFn: getGfenceHealth,
    retry: false,
  });

  const { data: erpBranches = [] } = useQuery({
    queryKey: ["gfence-erp-branches"],
    queryFn: getAllBranches,
    staleTime: 5 * 60_000,
  });

  const filteredErpBranches = useMemo(
    () => erpBranches.filter((b) => b.name !== "Smart Up"),
    [erpBranches],
  );

  useEffect(() => {
    if (!selectedErpBranch && filteredErpBranches.length > 0) {
      setSelectedErpBranch(filteredErpBranches[0].name);
      setBranchCode(filteredErpBranches[0].abbr || "");
    }
  }, [filteredErpBranches, selectedErpBranch]);

  const { data: branchesRes, isLoading: branchesLoading, error: branchesError } = useQuery({
    queryKey: ["gfence-branches"],
    queryFn: getGfenceBranches,
    retry: false,
  });

  const { data: attRes, isLoading: attLoading } = useQuery({
    queryKey: ["gfence-attendance-admin", selectedDate],
    queryFn: () => getGfenceAttendance({ from: selectedDate, to: selectedDate, limit: 200 }),
    retry: false,
  });

  const { data: empRes } = useQuery({
    queryKey: ["gfence-erp-employees", selectedErpBranch],
    queryFn: () =>
      getEmployees({
        company: selectedErpBranch || undefined,
        status: "Active",
        limit_page_length: 300,
      }),
    enabled: !!selectedErpBranch,
    staleTime: 5 * 60_000,
  });

  const syncableStaff = useMemo(
    () =>
      (empRes?.data ?? [])
        .map((e) => ({
          email: (e.user_id || e.personal_email || "").trim().toLowerCase(),
          fullName: e.employee_name,
          branchName: e.company || selectedErpBranch || undefined,
          role: "STAFF" as const,
          isActive: true,
        }))
        .filter((s) => s.email.includes("@")),
    [empRes, selectedErpBranch],
  );

  const saveBranchMut = useMutation({
    mutationFn: () =>
      saveGfenceBranch({
        name: selectedErpBranch.trim(),
        code: branchCode.trim() || undefined,
        lat: Number(lat),
        lng: Number(lng),
        boundaryType: "CIRCLE",
        radiusMeters: Number(radiusMeters) || 150,
      }),
    onSuccess: (res) => {
      setFeedback({
        kind: "ok",
        text: `${res.created ? "Created" : "Updated"} geofence for "${String(res.branch.name)}".`,
      });
      queryClient.invalidateQueries({ queryKey: ["gfence-branches"] });
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const syncStaffMut = useMutation({
    mutationFn: () => syncGfenceStaff(syncableStaff),
    onSuccess: (res) => {
      setFeedback({
        kind: "ok",
        text: `Synced ${res.created + res.updated} staff in ${selectedErpBranch} (${res.created} new, ${res.updated} updated).`,
      });
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      setFeedback({ kind: "err", text: "Browser geolocation is unavailable." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setFeedback({ kind: "ok", text: "Filled latitude/longitude from current GPS fix." });
      },
      (err) => setFeedback({ kind: "err", text: err.message || "Unable to get GPS location." }),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div className="space-y-6">
      <BreadcrumbNav />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" />
            Geofence Setup &amp; Staff Sync (HR / Director)
          </h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Configure branch geofence coordinates, sync staff to G-Fence, and monitor check-ins across branches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {health?.ok ? (
            <Badge variant="success">
              {health.serviceBindingActive ? "Service Binding Active" : "Connected"} · {health.workspaceSlug}
            </Badge>
          ) : (
            <Badge variant="warning">G-Fence Offline</Badge>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-[10px] px-4 py-3 text-sm flex items-center gap-2 border ${
            feedback.kind === "ok"
              ? "bg-success/10 text-success border-success/20"
              : "bg-error/10 text-error border-error/20"
          }`}
        >
          {feedback.kind === "ok" ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Configure Branch Geofence & Staff Sync */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Branch Geofence Coordinates &amp; Staff Sync</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-text-secondary">Select ERP Branch</label>
                {filteredErpBranches.length > 0 ? (
                  <select
                    value={selectedErpBranch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedErpBranch(val);
                      const match = filteredErpBranches.find((b) => b.name === val);
                      if (match?.abbr) setBranchCode(match.abbr);
                    }}
                    className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-sm text-text-primary"
                  >
                    {filteredErpBranches.map((b) => (
                      <option key={b.name} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    value={selectedErpBranch}
                    onChange={(e) => setSelectedErpBranch(e.target.value)}
                    placeholder="Smart Up Kadavanthara"
                  />
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Branch Code</label>
                <Input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} placeholder="KADV" />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Radius (meters)</label>
                <Input value={radiusMeters} onChange={(e) => setRadiusMeters(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Latitude</label>
                <Input value={lat} onChange={(e) => setLat(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Longitude</label>
                <Input value={lng} onChange={(e) => setLng(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => saveBranchMut.mutate()}
                disabled={saveBranchMut.isPending || !selectedErpBranch.trim()}
              >
                <Save className="h-4 w-4 mr-1.5" />
                {saveBranchMut.isPending ? "Saving..." : "Save Branch Geofence"}
              </Button>
              <Button type="button" variant="outline" onClick={handleUseMyGps}>
                <LocateFixed className="h-4 w-4 mr-1.5" />
                Use Current GPS
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => syncStaffMut.mutate()}
                disabled={syncStaffMut.isPending || syncableStaff.length === 0}
              >
                <Users className="h-4 w-4 mr-1.5" />
                {syncStaffMut.isPending
                  ? "Syncing..."
                  : `Sync Branch Staff (${syncableStaff.length})`}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Configured Branches List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Configured G-Fence Branches</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["gfence-branches"] })}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {branchesLoading ? (
              <p className="text-xs text-text-secondary">Loading G-Fence branches…</p>
            ) : branchesError ? (
              <p className="text-xs text-warning">{(branchesError as Error).message}</p>
            ) : (branchesRes?.branches?.length ?? 0) === 0 ? (
              <p className="text-xs text-text-tertiary">No branches configured yet.</p>
            ) : (
              branchesRes!.branches.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => {
                    setSelectedErpBranch(b.name);
                    setBranchCode(b.code || "");
                    if (b.lat != null) setLat(String(b.lat));
                    if (b.lng != null) setLng(String(b.lng));
                    if (b.radius_meters != null) setRadiusMeters(String(b.radius_meters));
                  }}
                  className="w-full text-left rounded-[8px] border border-border-light p-2.5 text-xs flex items-center justify-between hover:border-primary/40 transition-colors"
                >
                  <div>
                    <p className="font-semibold text-text-primary">
                      {b.name} {b.code ? `(${b.code})` : ""}
                    </p>
                    <p className="text-[11px] text-text-tertiary">
                      {b.lat}, {b.lng} · {b.radius_meters ?? 100}m ({b.boundary_type})
                    </p>
                  </div>
                  <Badge variant="success" className="text-[10px]">Active</Badge>
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Organization-Wide Attendance Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <CardTitle className="text-base">Organization G-Fence Check-Ins</CardTitle>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-text-secondary" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-9 rounded-[8px] border border-border-input bg-surface px-2.5 text-xs text-text-primary"
            />
          </div>
        </CardHeader>
        <CardContent>
          {attLoading ? (
            <p className="text-xs text-text-secondary">Loading G-Fence attendance…</p>
          ) : (attRes?.records?.length ?? 0) === 0 ? (
            <p className="text-xs text-text-tertiary">No check-ins recorded for {selectedDate}.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border-light text-left text-text-secondary">
                    <th className="py-2 pr-4">Staff</th>
                    <th className="py-2 pr-4">Branch</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Punch In</th>
                    <th className="py-2 pr-4">Punch Out</th>
                    <th className="py-2 pr-4">Worked</th>
                    <th className="py-2">Distance</th>
                  </tr>
                </thead>
                <tbody>
                  {attRes!.records.map((r) => (
                    <tr key={r.id} className="border-b border-border-light/60">
                      <td className="py-2 pr-4">
                        <p className="font-medium text-text-primary">{r.user.fullName}</p>
                        <p className="text-[11px] text-text-tertiary">{r.user.email}</p>
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">{r.branch?.name || "—"}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={r.status === "COMPLETED" ? "success" : "warning"} className="text-[10px]">
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">{r.punchInAt || "—"}</td>
                      <td className="py-2 pr-4 text-text-secondary">{r.punchOutAt || "—"}</td>
                      <td className="py-2 pr-4 text-text-secondary">{r.minutesWorked} min</td>
                      <td className="py-2 text-text-secondary">
                        {r.punchInDistanceMeters != null ? `${Math.round(r.punchInDistanceMeters)} m` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
