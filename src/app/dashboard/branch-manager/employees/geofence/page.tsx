"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, RefreshCw, Users, CheckCircle, AlertTriangle, Navigation, Save } from "lucide-react";
import { BreadcrumbNav } from "@/components/layout/BreadcrumbNav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/lib/hooks/useAuth";
import { getEmployees } from "@/lib/api/employees";
import {
  getGfenceAttendance,
  getGfenceBranches,
  getGfenceHealth,
  getGfencePunchStatus,
  saveGfenceBranch,
  submitGfencePunch,
  syncGfenceStaff,
} from "@/lib/api/gfence";

export default function BranchGeofencePage() {
  const { defaultCompany } = useAuth();
  const queryClient = useQueryClient();

  const [today] = useState(() => new Date().toISOString().split("T")[0]);
  const [branchName, setBranchName] = useState(defaultCompany || "Kadavanthara Staging");
  const [branchCode, setBranchCode] = useState("KADV");
  const [lat, setLat] = useState("9.9675");
  const [lng, setLng] = useState("76.2981");
  const [radiusMeters, setRadiusMeters] = useState("150");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const { data: health } = useQuery({
    queryKey: ["gfence-health"],
    queryFn: getGfenceHealth,
    retry: false,
  });

  const { data: branchesRes, isLoading: branchesLoading, error: branchesError } = useQuery({
    queryKey: ["gfence-branches"],
    queryFn: getGfenceBranches,
    retry: false,
  });

  const { data: attRes, isLoading: attLoading } = useQuery({
    queryKey: ["gfence-attendance", today],
    queryFn: () => getGfenceAttendance({ from: today, to: today, limit: 100 }),
    retry: false,
  });

  const { data: punchRes } = useQuery({
    queryKey: ["gfence-my-punch"],
    queryFn: getGfencePunchStatus,
    retry: false,
  });

  const { data: empRes } = useQuery({
    queryKey: ["employees", defaultCompany, "Active"],
    queryFn: () => getEmployees({ company: defaultCompany || undefined, status: "Active", limit_page_length: 200 }),
    enabled: !!defaultCompany,
    staleTime: 5 * 60_000,
  });

  const syncableStaff = useMemo(
    () =>
      (empRes?.data ?? [])
        .map((e) => ({
          email: (e.user_id || e.personal_email || "").trim().toLowerCase(),
          fullName: e.employee_name,
          branchName: e.company || defaultCompany || undefined,
          role: "STAFF" as const,
          isActive: true,
        }))
        .filter((s) => s.email.includes("@")),
    [empRes, defaultCompany],
  );

  const saveBranchMut = useMutation({
    mutationFn: () =>
      saveGfenceBranch({
        name: branchName.trim(),
        code: branchCode.trim() || undefined,
        lat: Number(lat),
        lng: Number(lng),
        boundaryType: "CIRCLE",
        radiusMeters: Number(radiusMeters) || 150,
      }),
    onSuccess: (res) => {
      setFeedback({
        kind: "ok",
        text: `${res.created ? "Created" : "Updated"} geofence branch "${res.branch.name}".`,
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
        text: `Synced ${res.created + res.updated} employees to G-Fence (${res.created} new, ${res.updated} updated).`,
      });
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const punchMut = useMutation({
    mutationFn: (action: "punch-in" | "punch-out") =>
      submitGfencePunch({
        action,
        lat: Number(lat),
        lng: Number(lng),
        accuracyMeters: 15,
        verificationMethod: "GEOFENCE_TAP",
      }),
    onSuccess: (res, action) => {
      setFeedback({
        kind: "ok",
        text: `${action} succeeded on G-Fence staging (Frappe sync: ${res?.frappeSync ?? "guarded"}).`,
      });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
      queryClient.invalidateQueries({ queryKey: ["gfence-attendance", today] });
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  return (
    <div className="space-y-6">
      <BreadcrumbNav />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" />
            Branch Geofence &amp; G-Fence Staging
          </h1>
          <p className="text-sm text-text-secondary mt-0.5">
            Manage branch coordinates, sync staff to G-Fence staging, and verify live check-ins safely.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {health?.ok ? (
            <Badge variant="success">
              {health.serviceBindingActive ? "Service Binding Active" : "HTTP Connected"} · {health.workspaceSlug}
            </Badge>
          ) : (
            <Badge variant="warning">G-Fence Pending Config</Badge>
          )}
          <Badge variant={punchRes?.frappeSyncEnabled ? "warning" : "default"}>
            {punchRes?.frappeSyncEnabled ? "Frappe Sync ON" : "Frappe Writes Guarded (OFF)"}
          </Badge>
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
        {/* Configure Branch Geofence */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Branch Geofence Coordinates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-text-secondary">Branch Name</label>
                <Input value={branchName} onChange={(e) => setBranchName(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Branch Code</label>
                <Input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Latitude</label>
                <Input value={lat} onChange={(e) => setLat(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Longitude</label>
                <Input value={lng} onChange={(e) => setLng(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Radius (meters)</label>
                <Input value={radiusMeters} onChange={(e) => setRadiusMeters(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => saveBranchMut.mutate()}
                disabled={saveBranchMut.isPending}
              >
                <Save className="h-4 w-4 mr-1.5" />
                {saveBranchMut.isPending ? "Saving..." : "Save Branch Geofence"}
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
                  : `Sync Staff (${syncableStaff.length})`}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Staging Branches & Test Punch */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Configured Branches &amp; Punch Test</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["gfence-branches"] })}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {branchesLoading ? (
              <p className="text-xs text-text-secondary">Loading G-Fence branches…</p>
            ) : branchesError ? (
              <p className="text-xs text-warning">{(branchesError as Error).message}</p>
            ) : (branchesRes?.branches?.length ?? 0) === 0 ? (
              <p className="text-xs text-text-tertiary">No branches in workspace yet.</p>
            ) : (
              <div className="space-y-2">
                {branchesRes!.branches.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-[8px] border border-border-light p-2.5 text-xs flex items-center justify-between"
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
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-border-light flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => punchMut.mutate("punch-in")}
                disabled={punchMut.isPending}
              >
                <Navigation className="h-3.5 w-3.5 mr-1.5" />
                Test Punch-In (Using Coords)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => punchMut.mutate("punch-out")}
                disabled={punchMut.isPending}
              >
                Test Punch-Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Attendance Records from G-Fence */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today&apos;s G-Fence Check-Ins ({today})</CardTitle>
        </CardHeader>
        <CardContent>
          {attLoading ? (
            <p className="text-xs text-text-secondary">Loading G-Fence attendance…</p>
          ) : (attRes?.records?.length ?? 0) === 0 ? (
            <p className="text-xs text-text-tertiary">No check-ins recorded today on G-Fence staging.</p>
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
                      <td className="py-2 pr-4 font-medium text-text-primary">{r.user.fullName}</td>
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
