"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  LogIn,
  LogOut,
  Coffee,
  RefreshCw,
  LocateFixed,
  CheckCircle,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { BreadcrumbNav } from "@/components/layout/BreadcrumbNav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { GoogleGeofenceMapPicker, type GeoPoint } from "@/components/attendance/GoogleGeofenceMapPicker";
import { getBrowserLocation } from "@/lib/utils/geolocation";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  getGfenceAttendance,
  getGfencePunchStatus,
  submitGfencePunch,
} from "@/lib/api/gfence";

interface GpsFix {
  lat: number;
  lng: number;
  accuracyMeters: number;
  capturedAt: string;
}

interface StaffStatusPayload {
  staff?: {
    fullName?: string;
    email?: string;
    branch?: {
      id?: string;
      name?: string;
      code?: string | null;
      lat?: number | null;
      lng?: number | null;
      geofence?: {
        boundaryType?: "CIRCLE" | "POLYGON" | "NONE";
        centerLat?: number | null;
        centerLng?: number | null;
        radiusMeters?: number | null;
        polygon?: GeoPoint[] | null;
      };
    };
  };
  today?: {
    status?: string;
    punchInAt?: string | null;
    punchOutAt?: string | null;
    minutesWorked?: number;
    minutesOnBreak?: number;
    punchInDistanceMeters?: number | null;
  } | null;
  rules?: {
    manualBreaksEnabled?: boolean;
    punchToleranceMeters?: number;
    maxGpsAccuracyMeters?: number;
  };
  canPunchIn?: boolean;
  canPunchOut?: boolean;
  isOnBreak?: boolean;
  punchInBlockedByLeave?: { leaveRequestId: string; status: string } | null;
}

function formatIsoTime(val?: string | null): string {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function StaffPunchView() {
  const { user, defaultCompany } = useAuth();
  const queryClient = useQueryClient();

  const [today] = useState(() => new Date().toISOString().split("T")[0]);
  const [gps, setGps] = useState<GpsFix | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const captureGps = useCallback(async (forceFresh = false) => {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const fix = await getBrowserLocation({ forceFresh });
      setGps({
        lat: fix.lat,
        lng: fix.lng,
        accuracyMeters: fix.accuracyMeters,
        capturedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
    } catch (err) {
      setGpsError((err as Error).message);
    } finally {
      setGpsLoading(false);
    }
  }, []);

  useEffect(() => {
    captureGps();
  }, [captureGps]);

  const {
    data: punchRes,
    isLoading: statusLoading,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ["gfence-my-punch"],
    queryFn: getGfencePunchStatus,
    retry: false,
  });

  const { data: myHistoryRes, isLoading: historyLoading } = useQuery({
    queryKey: ["gfence-my-attendance"],
    queryFn: () => getGfenceAttendance({ limit: 14 }),
    retry: false,
  });

  const status = (punchRes?.data ?? null) as StaffStatusPayload | null;
  const statusError = punchRes?.error || null;
  const canPunchIn = Boolean(status?.canPunchIn);
  const canPunchOut = Boolean(status?.canPunchOut);
  const isOnBreak = Boolean(status?.isOnBreak);
  const manualBreaks = Boolean(status?.rules?.manualBreaksEnabled);

  const punchMutation = useMutation({
    mutationFn: (action: "punch-in" | "punch-out" | "break-start" | "break-end") => {
      if (!gps) {
        throw new Error("Capture GPS location before punching.");
      }
      return submitGfencePunch({
        action,
        lat: gps.lat,
        lng: gps.lng,
        accuracyMeters: gps.accuracyMeters,
        verificationMethod: "GEOFENCE_TAP",
      });
    },
    onSuccess: (res, action) => {
      const label =
        action === "punch-in"
          ? "Punched in"
          : action === "punch-out"
            ? "Punched out"
            : action === "break-start"
              ? "Break started"
              : "Break ended";
      setFeedback({
        kind: "ok",
        text: `${label} successfully.${res?.frappeSync === "skipped_staging_guard" ? " (Staging mode)" : ""}`,
      });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-attendance"] });
    },
    onError: (err) => {
      setFeedback({ kind: "err", text: (err as Error).message });
    },
  });

  const maxGpsAccuracyMeters = status?.rules?.maxGpsAccuracyMeters ?? 250;
  const gpsTooWeak = Boolean(gps && maxGpsAccuracyMeters > 0 && gps.accuracyMeters > maxGpsAccuracyMeters);
  const shiftStatus = status?.today?.status || (canPunchOut ? (isOnBreak ? "ON_BREAK" : "OPEN") : "NOT_PUNCHED_IN");

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <BreadcrumbNav />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" />
            My Punch In / Punch Out
          </h1>
          <p className="text-sm text-text-secondary mt-0.5">
            {user?.full_name || user?.email} · {status?.staff?.branch?.name || defaultCompany || "Branch Unassigned"} · {today}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant={
              shiftStatus === "COMPLETED"
                ? "success"
                : shiftStatus === "OPEN" || shiftStatus === "ON_BREAK"
                  ? "warning"
                  : "default"
            }
          >
            {shiftStatus.replace(/_/g, " ")}
          </Badge>
          {punchRes?.frappeSyncEnabled === false && (
            <Badge variant="default" className="text-[11px]">
              <ShieldCheck className="h-3 w-3 mr-1" /> Staging Safe Mode
            </Badge>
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

      {statusError && (
        <div className="rounded-[10px] px-4 py-3 text-sm flex items-center gap-2 border bg-warning/10 text-warning border-warning/20">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>{statusError} — Ask HR or a Director to assign and sync your branch geofence.</span>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* GPS & Punch Actions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Live Attendance Punch</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFeedback(null);
                captureGps(true);
                refetchStatus();
              }}
              disabled={gpsLoading || statusLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${gpsLoading ? "animate-spin" : ""}`} />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-[10px] border border-border-light bg-app-bg p-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-text-secondary flex items-center gap-1.5">
                  <LocateFixed className="h-3.5 w-3.5 text-primary" /> Current GPS Fix
                </span>
                {gps && (
                  <Badge variant={gpsTooWeak ? "warning" : "success"} className="text-[10px]">
                    {gpsTooWeak
                      ? `Weak (±${gps.accuracyMeters}m > ${maxGpsAccuracyMeters}m)`
                      : `Ready (±${gps.accuracyMeters}m)`}
                  </Badge>
                )}
              </div>
              {gps ? (
                <>
                  <p className="text-text-primary font-mono">
                    {gps.lat.toFixed(6)}, {gps.lng.toFixed(6)} · {gps.capturedAt}
                  </p>
                  {gpsTooWeak && (
                    <p className="text-warning">
                      Location accuracy is ±{gps.accuracyMeters}m (limit ±{maxGpsAccuracyMeters}m). Click refresh or wait outdoors for a sharper fix.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-warning">
                  {gpsError || "Acquiring GPS coordinates…"}
                </p>
              )}
            </div>

            {status?.punchInBlockedByLeave && (
              <p className="text-xs text-warning">
                Punching is blocked today due to a {status.punchInBlockedByLeave.status.toLowerCase()} leave request.
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              {canPunchIn && (
                <Button
                  type="button"
                  onClick={() => punchMutation.mutate("punch-in")}
                  disabled={!gps || punchMutation.isPending || Boolean(statusError)}
                  className="flex-1 min-w-[140px]"
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  {punchMutation.isPending ? "Submitting..." : "Punch In"}
                </Button>
              )}

              {canPunchOut && manualBreaks && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => punchMutation.mutate(isOnBreak ? "break-end" : "break-start")}
                  disabled={!gps || punchMutation.isPending}
                >
                  <Coffee className="h-4 w-4 mr-1.5" />
                  {isOnBreak ? "End Break" : "Start Break"}
                </Button>
              )}

              {canPunchOut && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => punchMutation.mutate("punch-out")}
                  disabled={!gps || punchMutation.isPending}
                  className="flex-1 min-w-[140px]"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  {punchMutation.isPending ? "Submitting..." : "Punch Out"}
                </Button>
              )}

              {!statusLoading && !statusError && !canPunchIn && !canPunchOut && (
                <p className="text-xs text-text-secondary">
                  Today&apos;s shift is already completed.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Today Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today&apos;s Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-[8px] border border-border-light p-3">
                <p className="text-text-tertiary">Punch In</p>
                <p className="text-sm font-semibold text-text-primary mt-1">
                  {formatIsoTime(status?.today?.punchInAt)}
                </p>
              </div>
              <div className="rounded-[8px] border border-border-light p-3">
                <p className="text-text-tertiary">Punch Out</p>
                <p className="text-sm font-semibold text-text-primary mt-1">
                  {formatIsoTime(status?.today?.punchOutAt)}
                </p>
              </div>
              <div className="rounded-[8px] border border-border-light p-3">
                <p className="text-text-tertiary">Worked</p>
                <p className="text-sm font-semibold text-text-primary mt-1 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  {status?.today?.minutesWorked ?? 0} min
                </p>
              </div>
              <div className="rounded-[8px] border border-border-light p-3">
                <p className="text-text-tertiary">Geofence Distance</p>
                <p className="text-sm font-semibold text-text-primary mt-1">
                  {status?.today?.punchInDistanceMeters != null
                    ? `${Math.round(status.today.punchInDistanceMeters)} m`
                    : "—"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Branch Geofence Map Preview */}
      {status?.staff?.branch && (status.staff.branch.lat != null || (status.staff.branch.geofence?.polygon?.length ?? 0) > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Branch Geofence Map</CardTitle>
          </CardHeader>
          <CardContent>
            <GoogleGeofenceMapPicker
              readOnly
              lat={status.staff.branch.geofence?.centerLat ?? status.staff.branch.lat ?? null}
              lng={status.staff.branch.geofence?.centerLng ?? status.staff.branch.lng ?? null}
              radiusMeters={status.staff.branch.geofence?.radiusMeters ?? 150}
              boundaryType={status.staff.branch.geofence?.boundaryType ?? "CIRCLE"}
              polygon={status.staff.branch.geofence?.polygon ?? []}
              userLat={gps?.lat ?? null}
              userLng={gps?.lng ?? null}
              height={240}
            />
          </CardContent>
        </Card>
      )}

      {/* Personal Recent Punch History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">My Recent Check-Ins</CardTitle>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <p className="text-xs text-text-secondary">Loading recent check-ins…</p>
          ) : (myHistoryRes?.records?.length ?? 0) === 0 ? (
            <p className="text-xs text-text-tertiary">No recent punch records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border-light text-left text-text-secondary">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Branch</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Punch In</th>
                    <th className="py-2 pr-4">Punch Out</th>
                    <th className="py-2">Worked</th>
                  </tr>
                </thead>
                <tbody>
                  {myHistoryRes!.records.map((r) => (
                    <tr key={r.id} className="border-b border-border-light/60">
                      <td className="py-2 pr-4 font-medium text-text-primary">{r.workDate}</td>
                      <td className="py-2 pr-4 text-text-secondary">{r.branch?.name || "—"}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={r.status === "COMPLETED" ? "success" : "warning"} className="text-[10px]">
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">{formatIsoTime(r.punchInAt)}</td>
                      <td className="py-2 pr-4 text-text-secondary">{formatIsoTime(r.punchOutAt)}</td>
                      <td className="py-2 text-text-secondary">{r.minutesWorked} min</td>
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
