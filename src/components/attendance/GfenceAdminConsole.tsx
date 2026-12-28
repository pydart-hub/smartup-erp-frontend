"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  RefreshCw,
  Users,
  CheckCircle,
  AlertTriangle,
  Save,
  LocateFixed,
  Lock,
  Pencil,
  Plus,
} from "lucide-react";
import { BreadcrumbNav } from "@/components/layout/BreadcrumbNav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  GoogleGeofenceMapPicker,
  type GeoPoint,
} from "@/components/attendance/GoogleGeofenceMapPicker";
import { GfenceLiveCheckinsCard } from "@/components/attendance/GfenceLiveCheckinsCard";
import { GfenceRequestsApprovalCard } from "@/components/attendance/GfenceRequestsApprovalCard";
import { GfenceRulesCard } from "@/components/attendance/GfenceRulesCard";
import { GfenceStaffManager } from "@/components/attendance/GfenceStaffManager";
import { getBrowserLocation } from "@/lib/utils/geolocation";
import { getAllBranches } from "@/lib/api/director";
import { getEmployees } from "@/lib/api/employees";
import {
  getGfenceBranches,
  getGfenceHealth,
  saveGfenceBranch,
  syncGfenceStaff,
  type GfenceBranchRecord,
} from "@/lib/api/gfence";

function parsePolygonJson(raw?: string | null): GeoPoint[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is GeoPoint =>
        Boolean(p) &&
        typeof (p as GeoPoint).lat === "number" &&
        typeof (p as GeoPoint).lng === "number",
    );
  } catch {
    return [];
  }
}

export function GfenceAdminConsole() {
  const queryClient = useQueryClient();
  const [selectedErpBranch, setSelectedErpBranch] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [boundaryType, setBoundaryType] = useState<"CIRCLE" | "POLYGON">("POLYGON");
  const [lat, setLat] = useState("9.9675");
  const [lng, setLng] = useState("76.2981");
  const [radiusMeters, setRadiusMeters] = useState("150");
  const [polygonPoints, setPolygonPoints] = useState<GeoPoint[]>([]);
  const [isConfiguredBranch, setIsConfiguredBranch] = useState(false);
  const [isBoundaryLocked, setIsBoundaryLocked] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsFix, setGpsFix] = useState<{ lat: number; lng: number; accuracyMeters: number; source: string } | null>(null);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ lat: number; lng: number; zoom?: number; key: number } | null>(null);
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

  const { data: branchesRes, isLoading: branchesLoading, error: branchesError } = useQuery({
    queryKey: ["gfence-branches"],
    queryFn: getGfenceBranches,
    retry: false,
  });

  const findConfiguredMatch = (
    branchName: string,
    abbr?: string,
    list?: GfenceBranchRecord[],
  ): GfenceBranchRecord | undefined =>
    (list ?? []).find(
      (b) =>
        b.name.toLowerCase() === branchName.toLowerCase() ||
        (abbr && b.code && b.code.toLowerCase() === abbr.toLowerCase()),
    );

  const unconfiguredErpBranches = useMemo(
    () =>
      filteredErpBranches.filter(
        (b) => !findConfiguredMatch(b.name, b.abbr, branchesRes?.branches),
      ),
    [filteredErpBranches, branchesRes?.branches],
  );

  const loadBranchIntoForm = (branchName: string, abbr?: string, list?: GfenceBranchRecord[]) => {
    const match = findConfiguredMatch(branchName, abbr, list);
    if (match) {
      setIsConfiguredBranch(true);
      setIsBoundaryLocked(true);
      setBranchCode(match.code || abbr || "");
      setLat(match.lat != null ? String(match.lat) : "9.9675");
      setLng(match.lng != null ? String(match.lng) : "76.2981");
      setRadiusMeters(match.radius_meters != null ? String(match.radius_meters) : "150");
      const pts = parsePolygonJson(match.polygon_json);
      setPolygonPoints(pts);
      setBoundaryType(match.boundary_type === "POLYGON" && pts.length >= 3 ? "POLYGON" : "CIRCLE");
      if (match.lat != null && match.lng != null) {
        setFocusRequest({ lat: match.lat, lng: match.lng, zoom: 17, key: Date.now() });
      }
    } else {
      setIsConfiguredBranch(false);
      setIsBoundaryLocked(false);
      if (abbr) setBranchCode(abbr);
      setPolygonPoints([]);
      setBoundaryType("POLYGON");
    }
  };

  useEffect(() => {
    if (branchesLoading) return;
    if (!selectedErpBranch) {
      const target = unconfiguredErpBranches[0] ?? filteredErpBranches[0];
      if (target) {
        setSelectedErpBranch(target.name);
        loadBranchIntoForm(target.name, target.abbr, branchesRes?.branches);
      }
    }
  }, [branchesLoading, unconfiguredErpBranches, filteredErpBranches, selectedErpBranch, branchesRes?.branches]);

  const hydratedBranchFormKeyRef = useRef("");
  useEffect(() => {
    if (selectedErpBranch && branchesRes?.branches) {
      const erpMatch = filteredErpBranches.find((b) => b.name === selectedErpBranch);
      const configuredMatch = findConfiguredMatch(selectedErpBranch, erpMatch?.abbr, branchesRes.branches);
      const formKey = `${selectedErpBranch}::${configuredMatch?.id ?? "unconfigured"}`;
      if (hydratedBranchFormKeyRef.current !== formKey) {
        loadBranchIntoForm(selectedErpBranch, erpMatch?.abbr, branchesRes.branches);
        hydratedBranchFormKeyRef.current = formKey;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedErpBranch, branchesRes?.branches]);

  const { data: allEmpRes } = useQuery({
    queryKey: ["gfence-erp-employees-all"],
    queryFn: () =>
      getEmployees({
        status: "Active",
        limit_page_length: 500,
      }),
    staleTime: 5 * 60_000,
  });

  const allErpEmployees = useMemo(() => allEmpRes?.data ?? [], [allEmpRes?.data]);

  const selectedBranchEmployees = useMemo(
    () =>
      allErpEmployees.filter(
        (e) =>
          selectedErpBranch &&
          e.company?.toLowerCase() === selectedErpBranch.toLowerCase(),
      ),
    [allErpEmployees, selectedErpBranch],
  );

  const syncableStaff = useMemo(
    () =>
      selectedBranchEmployees
        .map((e) => ({
          email: (e.user_id || e.personal_email || "").trim().toLowerCase(),
          fullName: e.employee_name,
          branchName: e.company || selectedErpBranch || undefined,
          isActive: true,
        }))
        .filter((s) => s.email.includes("@")),
    [selectedBranchEmployees, selectedErpBranch],
  );

  const saveBranchMut = useMutation({
    mutationFn: () => {
      if (boundaryType === "POLYGON" && polygonPoints.length < 3) {
        throw new Error("Drop at least 3 corner points on the map for Polygon geofencing.");
      }
      const parsedLat = Number(lat);
      const parsedLng = Number(lng);
      if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
        throw new Error("Select a valid location on Google Maps or enter coordinates.");
      }
      return saveGfenceBranch({
        name: selectedErpBranch.trim(),
        code: branchCode.trim() || undefined,
        lat: parsedLat,
        lng: parsedLng,
        boundaryType,
        radiusMeters: Number(radiusMeters) || 150,
        polygon: boundaryType === "POLYGON" ? polygonPoints : undefined,
      });
    },
    onSuccess: (res) => {
      setIsConfiguredBranch(true);
      setIsBoundaryLocked(true);
      setFeedback({
        kind: "ok",
        text: `${res.created ? "Created" : "Updated"} ${boundaryType} geofence for "${String(res.branch.name)}" (boundary locked).`,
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
      queryClient.invalidateQueries({ queryKey: ["gfence-staff-directory"] });
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const handleUseMyGps = async () => {
    setGpsLoading(true);
    setGpsStatusMsg(null);
    setFeedback(null);
    try {
      const fix = await getBrowserLocation();
      setLat(String(fix.lat));
      setLng(String(fix.lng));
      setGpsFix(fix);
      setFocusRequest({ lat: fix.lat, lng: fix.lng, zoom: 18, key: Date.now() });
      const msg = `Location locked (${fix.lat}, ${fix.lng}, ±${fix.accuracyMeters}m${fix.source === "network-fallback" ? " via Wi-Fi/network" : ""}).`;
      setGpsStatusMsg({ kind: "ok", text: msg });
      setFeedback({ kind: "ok", text: msg });
    } catch (err) {
      const msg = (err as Error).message;
      setGpsStatusMsg({ kind: "err", text: msg });
      setFeedback({ kind: "err", text: msg });
    } finally {
      setGpsLoading(false);
    }
  };

  const parsedLat = Number.isFinite(Number(lat)) ? Number(lat) : null;
  const parsedLng = Number.isFinite(Number(lng)) ? Number(lng) : null;
  const parsedRadius = Math.max(10, Number(radiusMeters) || 150);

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
            Pick branch locations on Google Maps, adjust radius or polygon perimeter, and sync branch staff.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {/* Main Split: Form Controls + Live Google Maps Picker */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Branch Geofence Coordinates &amp; Staff Sync</CardTitle>
            <Badge
              variant={isConfiguredBranch ? (isBoundaryLocked ? "success" : "warning") : "default"}
              className="text-[10px]"
            >
              {isConfiguredBranch
                ? isBoundaryLocked
                  ? "Configured · Locked"
                  : "Editing Boundary"
                : "Not Configured Yet"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                {isConfiguredBranch ? (
                  <div className="rounded-[10px] border border-border-light bg-app-bg p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-text-secondary">
                        Configured Branch
                      </p>
                      <p className="text-sm font-semibold text-text-primary">
                        {selectedErpBranch}
                      </p>
                    </div>
                    {unconfiguredErpBranches.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const next = unconfiguredErpBranches[0]!;
                          setSelectedErpBranch(next.name);
                          loadBranchIntoForm(next.name, next.abbr, branchesRes?.branches);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        Setup Unconfigured ({unconfiguredErpBranches.length})
                      </Button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-text-secondary">
                        Select Unconfigured ERP Branch
                      </label>
                      <span className="text-[11px] text-text-tertiary">
                        {unconfiguredErpBranches.length} remaining
                      </span>
                    </div>
                    {unconfiguredErpBranches.length > 0 ? (
                      <select
                        value={selectedErpBranch}
                        onChange={(e) => setSelectedErpBranch(e.target.value)}
                        className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-sm text-text-primary"
                      >
                        {unconfiguredErpBranches.map((b) => (
                          <option key={b.name} value={b.name}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    ) : filteredErpBranches.length > 0 ? (
                      <p className="mt-1 text-xs text-success bg-success/10 border border-success/20 rounded-[8px] px-3 py-2">
                        All ERP branches are already configured. Click a branch card below to view or edit its boundary.
                      </p>
                    ) : (
                      <Input
                        value={selectedErpBranch}
                        onChange={(e) => setSelectedErpBranch(e.target.value)}
                        placeholder="Smart Up Kadavanthara"
                      />
                    )}
                  </>
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">Branch Code</label>
                <Input
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  placeholder="KADV"
                  disabled={isBoundaryLocked}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">Boundary Type</label>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={isBoundaryLocked}
                    onClick={() => setBoundaryType("POLYGON")}
                    className={`h-10 rounded-[8px] text-xs font-medium border transition-colors disabled:opacity-60 ${
                      boundaryType === "POLYGON"
                        ? "bg-primary text-white border-primary"
                        : "bg-surface text-text-secondary border-border-input hover:border-primary/40"
                    }`}
                  >
                    Polygon ({polygonPoints.length})
                  </button>
                  <button
                    type="button"
                    disabled={isBoundaryLocked}
                    onClick={() => setBoundaryType("CIRCLE")}
                    className={`h-10 rounded-[8px] text-xs font-medium border transition-colors disabled:opacity-60 ${
                      boundaryType === "CIRCLE"
                        ? "bg-primary text-white border-primary"
                        : "bg-surface text-text-secondary border-border-input hover:border-primary/40"
                    }`}
                  >
                    Circle Radius
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-text-secondary">Latitude</label>
                <Input
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  disabled={isBoundaryLocked}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Longitude</label>
                <Input
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  disabled={isBoundaryLocked}
                />
              </div>

              {boundaryType === "CIRCLE" && (
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-text-secondary">Radius (meters)</label>
                    <span className="text-xs font-semibold text-primary">{parsedRadius} m</span>
                  </div>
                  <div className="mt-1 flex items-center gap-3">
                    <input
                      type="range"
                      min={20}
                      max={1000}
                      step={10}
                      disabled={isBoundaryLocked}
                      value={Math.min(1000, Math.max(20, parsedRadius))}
                      onChange={(e) => setRadiusMeters(e.target.value)}
                      className="flex-1 accent-primary disabled:opacity-60"
                    />
                    <Input
                      value={radiusMeters}
                      onChange={(e) => setRadiusMeters(e.target.value)}
                      disabled={isBoundaryLocked}
                      className="w-24"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {isConfiguredBranch && isBoundaryLocked ? (
                <Button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setIsBoundaryLocked(false);
                  }}
                >
                  <Pencil className="h-4 w-4 mr-1.5" />
                  Unlock &amp; Edit Boundary
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    onClick={() => saveBranchMut.mutate()}
                    disabled={saveBranchMut.isPending || !selectedErpBranch.trim()}
                  >
                    <Save className="h-4 w-4 mr-1.5" />
                    {saveBranchMut.isPending
                      ? "Saving..."
                      : isConfiguredBranch
                        ? "Update Branch Geofence"
                        : "Save Branch Geofence"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUseMyGps}
                    disabled={gpsLoading}
                  >
                    <LocateFixed className={`h-4 w-4 mr-1.5 ${gpsLoading ? "animate-spin" : ""}`} />
                    {gpsLoading ? "Detecting GPS..." : "Use Current GPS"}
                  </Button>
                  {isConfiguredBranch && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        const erpMatch = filteredErpBranches.find(
                          (b) => b.name === selectedErpBranch,
                        );
                        loadBranchIntoForm(selectedErpBranch, erpMatch?.abbr, branchesRes?.branches);
                        setIsBoundaryLocked(true);
                      }}
                    >
                      <Lock className="h-4 w-4 mr-1.5" />
                      Cancel Edit
                    </Button>
                  )}
                </>
              )}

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
            {gpsStatusMsg && (
              <p className={`text-xs ${gpsStatusMsg.kind === "ok" ? "text-success" : "text-error"}`}>
                {gpsStatusMsg.text}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Google Maps Location Selector</CardTitle>
            {isConfiguredBranch && isBoundaryLocked && (
              <Badge variant="success" className="text-[10px]">
                <Lock className="h-3 w-3 mr-1" /> Boundary Locked
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            <GoogleGeofenceMapPicker
              readOnly={isConfiguredBranch && isBoundaryLocked}
              lockedLabel="Boundary locked — click Unlock & Edit Boundary to add or adjust points"
              lat={parsedLat}
              lng={parsedLng}
              radiusMeters={parsedRadius}
              boundaryType={boundaryType}
              polygon={polygonPoints}
              userLat={gpsFix?.lat ?? null}
              userLng={gpsFix?.lng ?? null}
              focusRequest={focusRequest}
              height={380}
              onChangeBoundaryType={(nextType) => setBoundaryType(nextType)}
              onChangeCoordinates={(newLat, newLng) => {
                setLat(String(newLat));
                setLng(String(newLng));
              }}
              onChangeRadius={(r) => setRadiusMeters(String(r))}
              onChangePolygon={(pts) => setPolygonPoints(pts)}
            />
          </CardContent>
        </Card>
      </div>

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
        <CardContent>
          {branchesLoading ? (
            <p className="text-xs text-text-secondary">Loading G-Fence branches…</p>
          ) : branchesError ? (
            <p className="text-xs text-warning">{(branchesError as Error).message}</p>
          ) : (branchesRes?.branches?.length ?? 0) === 0 ? (
            <p className="text-xs text-text-tertiary">No branches configured yet.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {branchesRes!.branches.map((b) => {
                const isSelected = selectedErpBranch.toLowerCase() === b.name.toLowerCase();
                return (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => {
                      setSelectedErpBranch(b.name);
                      loadBranchIntoForm(b.name, b.code || undefined, branchesRes?.branches);
                      setIsBoundaryLocked(true);
                    }}
                    className={`w-full text-left rounded-[8px] border p-2.5 text-xs flex items-center justify-between transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border-light hover:border-primary/40"
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-text-primary">
                        {b.name} {b.code ? `(${b.code})` : ""}
                      </p>
                      <p className="text-[11px] text-text-tertiary">
                        {b.lat}, {b.lng} · {b.radius_meters ?? 100}m ({b.boundary_type})
                      </p>
                    </div>
                    <Badge variant="success" className="text-[10px]">
                      {isSelected ? (isBoundaryLocked ? "Locked" : "Editing") : "Configured"}
                    </Badge>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Staff Adding & Branch Assignment (Branch-Wise View) */}
      <GfenceStaffManager
        branches={branchesRes?.branches ?? []}
        erpBranchNames={filteredErpBranches.map((b) => b.name)}
        selectedErpBranch={selectedErpBranch}
        erpEmployees={selectedBranchEmployees}
        allErpEmployees={allErpEmployees}
        onFeedback={(msg) => setFeedback(msg)}
      />

      {/* Geofence & Attendance Policy Rules */}
      <GfenceRulesCard
        branches={branchesRes?.branches ?? []}
        erpBranchNames={filteredErpBranches.map((b) => b.name)}
        onFeedback={(msg) => setFeedback(msg)}
      />

      {/* Leave & WFH Approvals Queue */}
      <GfenceRequestsApprovalCard onFeedback={(msg) => setFeedback(msg)} />

      {/* Live Organization Check-Ins Report */}
      <GfenceLiveCheckinsCard />
    </div>
  );
}
