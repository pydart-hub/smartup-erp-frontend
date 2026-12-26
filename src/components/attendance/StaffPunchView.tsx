"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  ChevronDown,
  ChevronUp,
  Navigation,
  KeyRound,
  X,
} from "lucide-react";
import { BreadcrumbNav } from "@/components/layout/BreadcrumbNav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { GoogleGeofenceMapPicker, type GeoPoint } from "@/components/attendance/GoogleGeofenceMapPicker";
import { GfenceStaffRequestsCard } from "@/components/attendance/GfenceStaffRequestsCard";
import { getBrowserLocation, watchBrowserLocation } from "@/lib/utils/geolocation";
import {
  DEFAULT_PUNCH_TOLERANCE_METERS,
  distanceToGeofenceMeters,
  formatDistanceMeters,
  getBranchAnchorPoint,
  haversineDistance,
} from "@/lib/utils/geofence";
import {
  formatAtBranchDuration,
  formatAwayDuration,
  formatElapsedSeconds,
  formatStaticWorkedMinutes,
} from "@/lib/utils/liveAttendance";
import { useLiveAttendanceCounts } from "@/hooks/useLiveAttendanceCounts";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  getGfenceAttendance,
  getGfenceLocalDate,
  getGfencePunchStatus,
  sendGfenceLocationPing,
  submitGfencePunch,
} from "@/lib/api/gfence";

interface GpsFix {
  lat: number;
  lng: number;
  accuracyMeters: number;
  capturedAt: string;
}

interface SessionItem {
  sessionIndex: number;
  punchInAt: string;
  punchOutAt: string | null;
  minutesWorked: number | null;
  isRepunch?: boolean;
  repunchReason?: string | null;
}

interface BreakItem {
  startedAt: string;
  endedAt: string | null;
  type: string;
}

interface ScheduleDay {
  weekday: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
}

interface BranchGeoItem {
  id?: string;
  name?: string;
  code?: string | null;
  location?: string | null;
  lat?: number | null;
  lng?: number | null;
  accessType?: "MAIN" | "VISITING" | string;
  geofence?: {
    boundaryType?: "CIRCLE" | "POLYGON" | "NONE";
    centerLat?: number | null;
    centerLng?: number | null;
    radiusMeters?: number | null;
    polygon?: GeoPoint[] | null;
  };
}

interface StaffStatusPayload {
  staff?: {
    fullName?: string;
    email?: string;
    branch?: BranchGeoItem | null;
    mainBranch?: BranchGeoItem | null;
    visitingBranches?: BranchGeoItem[];
    branches?: BranchGeoItem[];
  };
  isVisitingShift?: boolean;
  today?: {
    id?: string;
    workDate?: string;
    status?: string;
    punchInAt?: string | null;
    punchOutAt?: string | null;
    minutesWorked?: number;
    minutesOnBreak?: number;
    secondsOnBreak?: number;
    secondsOutsideGeofence?: number;
    isWfh?: boolean;
    wfhType?: string | null;
    metrics?: {
      atBranchSeconds?: number;
      secondsOutsideGeofence?: number;
      overtimeMinutes?: number;
      punchInDistanceMeters?: number | null;
      punchOutDistanceMeters?: number | null;
    } | null;
  } | null;
  todayMetrics?: {
    atBranchSeconds?: number;
  };
  rules?: {
    punchToleranceMeters?: number;
    maxGpsAccuracyMeters?: number | null;
    locationPingMs?: number;
    locationTrackingEnabled?: boolean;
    allowRepunchSameDay?: boolean;
    manualBreaksEnabled?: boolean;
    punchOutInsideGeofence?: boolean;
    overtimeEnabled?: boolean;
    autoPunchOutEnabled?: boolean;
    overtimeAtBranchMinutes?: number;
    autoPunchOutAfterMinutes?: number;
    paidAwayMinutesPerDay?: number;
    punchBranchPolicy?: "ASSIGNED_ONLY" | "ANY_TENANT_BRANCH";
    hasStaffOverride?: boolean;
    overrideReason?: string | null;
  };
  canPunchIn?: boolean;
  canPunchOut?: boolean;
  isOnBreak?: boolean;
  isPostShift?: boolean;
  isOvertime?: boolean;
  isCrossDate?: boolean;
  overtimeMinutesSoFar?: number;
  autoPunchOutInSeconds?: number | null;
  openSessionPunchInAt?: string | null;
  overtimeEligibleSince?: string | null;
  activeBreakStartedAt?: string | null;
  locationPingMs?: number;
  hasRepunch?: boolean;
  sessions?: SessionItem[];
  breaks?: BreakItem[];
  effectiveSchedule?: ScheduleDay[];
  scheduleSource?: string;
  punchInBlockedByLeave?: { leaveRequestId: string; status: string } | null;
  todayIsWfh?: boolean;
  todayWfhType?: string | null;
  punchVerification?: {
    mode?: string;
    allowPinFallback?: boolean;
    enrolled?: boolean;
    biometricRequired?: boolean;
    faceScanRequired?: boolean;
  };
}

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatIsoTime(val?: string | null): string {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function StaffPunchView() {
  const { user, defaultCompany } = useAuth();
  const queryClient = useQueryClient();

  const [today] = useState(() => getGfenceLocalDate());
  const [gps, setGps] = useState<GpsFix | null>(null);
  const gpsRef = useRef<GpsFix | null>(null);
  gpsRef.current = gps;
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err" | "warn"; text: string } | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedMapBranchId, setSelectedMapBranchId] = useState<string | null>(null);
  const [lastPingAt, setLastPingAt] = useState<string | null>(null);
  const [liveOverrides, setLiveOverrides] = useState<{
    secondsOutsideGeofence?: number;
    autoPunchOutInSeconds?: number | null;
    isPostShift?: boolean;
    isOvertime?: boolean;
  }>({});

  // Modals matching staff-liv
  const [repunchModalOpen, setRepunchModalOpen] = useState(false);
  const [repunchReason, setRepunchReason] = useState("");
  const [punchOutConfirmOpen, setPunchOutConfirmOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pendingAction, setPendingAction] = useState<{
    action: "punch-in" | "punch-out";
    repunchReason?: string;
  } | null>(null);

  const captureGps = useCallback(async (forceFresh = false) => {
    setGpsLoading(true);
    setGpsError(null);
    setPermissionDenied(false);
    try {
      const fix = await getBrowserLocation({ forceFresh });
      setGps({
        lat: fix.lat,
        lng: fix.lng,
        accuracyMeters: fix.accuracyMeters,
        capturedAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      });
    } catch (err) {
      const msg = (err as Error).message;
      setGpsError(msg);
      if (msg.toLowerCase().includes("permission denied")) {
        setPermissionDenied(true);
      }
    } finally {
      setGpsLoading(false);
    }
  }, []);

  useEffect(() => {
    captureGps(false);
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
  const shiftBranch = status?.staff?.branch ?? null;
  const mainBranch = status?.staff?.mainBranch ?? shiftBranch;
  const allowedBranches = useMemo<BranchGeoItem[]>(() => {
    const list = status?.staff?.branches ?? [];
    if (list.length > 0) return list;
    return shiftBranch ? [shiftBranch] : [];
  }, [status?.staff?.branches, shiftBranch]);

  const canPunchIn = Boolean(status?.canPunchIn);
  const canPunchOut = Boolean(status?.canPunchOut);
  const isOnBreak = Boolean(status?.isOnBreak);
  const isOnDuty = Boolean(canPunchOut && (status?.openSessionPunchInAt || status?.today?.punchInAt));
  const isRepunch = Boolean(canPunchIn && status?.today?.punchInAt && status?.today?.punchOutAt);
  const manualBreaks = Boolean(status?.rules?.manualBreaksEnabled ?? true);
  const locationTrackingEnabled = Boolean(status?.rules?.locationTrackingEnabled ?? true);
  const locationPingMs = status?.locationPingMs ?? status?.rules?.locationPingMs ?? 30_000;

  const punchToleranceMeters = status?.rules?.punchToleranceMeters ?? DEFAULT_PUNCH_TOLERANCE_METERS;
  const maxGpsAccuracyMeters = status?.rules?.maxGpsAccuracyMeters ?? 250;
  const effectiveToleranceMeters = punchToleranceMeters;
  const isWfhToday = Boolean(status?.todayIsWfh || status?.today?.isWfh);

  // Evaluate distances across all allowed branches when punching in; lock to active shift branch while on duty
  const branchEvaluations = useMemo(() => {
    return allowedBranches.map((b) => {
      const geo = b.geofence ?? null;
      const hasGeo = Boolean(geo && geo.boundaryType !== "NONE");
      const dist =
        gps && b.id && geo ? distanceToGeofenceMeters({ lat: gps.lat, lng: gps.lng }, geo) : null;
      const inRange =
        isWfhToday || !hasGeo || (dist != null && dist <= effectiveToleranceMeters);
      return { branch: b, hasGeo, dist, inRange };
    });
  }, [allowedBranches, gps, isWfhToday, effectiveToleranceMeters]);

  const matchedPunchBranchEval = useMemo(() => {
    if (branchEvaluations.length === 0) return null;
    const inRangeList = branchEvaluations.filter((item) => item.inRange && item.dist != null);
    if (inRangeList.length > 0) {
      return [...inRangeList].sort((a, b) => {
        const diff = (a.dist ?? 0) - (b.dist ?? 0);
        if (Math.abs(diff) > 1) return diff;
        if (a.branch.accessType === "MAIN") return -1;
        if (b.branch.accessType === "MAIN") return 1;
        return 0;
      })[0]!;
    }
    const withDist = branchEvaluations.filter((item) => item.dist != null);
    if (withDist.length > 0) {
      return [...withDist].sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0))[0]!;
    }
    return branchEvaluations[0]!;
  }, [branchEvaluations]);

  const branch = isOnDuty
    ? shiftBranch ?? matchedPunchBranchEval?.branch ?? null
    : matchedPunchBranchEval?.branch ?? shiftBranch;
  const fence = branch?.geofence ?? null;

  const fenceDistanceMeters = useMemo(() => {
    if (!gps || !fence || !branch?.id) return null;
    return distanceToGeofenceMeters({ lat: gps.lat, lng: gps.lng }, fence);
  }, [gps, fence, branch?.id]);

  const anchorDistanceMeters = useMemo(() => {
    if (!gps || !branch) return null;
    const anchor = getBranchAnchorPoint(branch);
    if (!anchor) return null;
    return haversineDistance({ lat: gps.lat, lng: gps.lng }, anchor);
  }, [gps, branch]);

  const hasFenceGeometry = Boolean(fence && fence.boundaryType !== "NONE");

  const withinPunchRange =
    isWfhToday ||
    !hasFenceGeometry ||
    (fenceDistanceMeters != null && fenceDistanceMeters <= effectiveToleranceMeters);

  const mapPreviewBranch = useMemo(() => {
    if (selectedMapBranchId) {
      const found = allowedBranches.find((b) => b.id === selectedMapBranchId);
      if (found) return found;
    }
    return branch;
  }, [selectedMapBranchId, allowedBranches, branch]);
  const mapPreviewFence = mapPreviewBranch?.geofence ?? null;

  const gpsTooWeak = Boolean(
    gps && maxGpsAccuracyMeters > 0 && gps.accuracyMeters > maxGpsAccuracyMeters,
  );

  const liveAwayTotal =
    liveOverrides.secondsOutsideGeofence ?? status?.today?.secondsOutsideGeofence ?? 0;

  const todaySchedule = useMemo(() => {
    const list = status?.effectiveSchedule ?? [];
    if (list.length === 0) return null;
    const wd = new Date().getDay();
    return list.find((s) => s.weekday === wd) ?? null;
  }, [status?.effectiveSchedule]);

  const livePunchInAt = status?.openSessionPunchInAt ?? status?.today?.punchInAt;
  const hasPriorClosedSessions = Boolean(
    isOnDuty && status?.openSessionPunchInAt && (status?.sessions?.length ?? 0) > 1,
  );

  const {
    liveWorkedSeconds,
    liveBreakSeconds,
    liveAwaySeconds,
    liveAtBranchSeconds,
  } = useLiveAttendanceCounts({
    active: isOnDuty,
    punchInAt: livePunchInAt,
    punchOutAt: status?.today?.punchOutAt,
    closedMinutesWorked: hasPriorClosedSessions ? status?.today?.minutesWorked ?? 0 : 0,
    secondsOutsideGeofence: liveAwayTotal,
    lastLocationPingAt: lastPingAt ?? livePunchInAt,
    currentlyOutside: isOnDuty && hasFenceGeometry && !withinPunchRange && fenceDistanceMeters != null,
    overtimeEligibleSince: status?.overtimeEligibleSince,
    scheduledStartTime: todaySchedule?.isWorking ? todaySchedule.startTime : undefined,
    scheduledEndTime: todaySchedule?.isWorking ? todaySchedule.endTime : undefined,
    secondsOnBreak: status?.today?.secondsOnBreak ?? 0,
    minutesOnBreak: status?.today?.minutesOnBreak ?? 0,
    activeBreakStartedAt: isOnBreak ? status?.activeBreakStartedAt : null,
    paidAwayMinutesPerDay: status?.rules?.paidAwayMinutesPerDay ?? 10,
  });

  // Watch browser GPS continuously while off-duty so distance & map pin stay live
  useEffect(() => {
    if (!branch?.id || isOnDuty) return;
    return watchBrowserLocation(
      (fix) => {
        setGpsError(null);
        setPermissionDenied(false);
        setGps({
          lat: fix.lat,
          lng: fix.lng,
          accuracyMeters: fix.accuracyMeters,
          capturedAt: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        });
      },
      (errMsg, denied) => {
        setGpsError(errMsg);
        if (denied) setPermissionDenied(true);
      },
      { minIntervalMs: 2500, minMoveMeters: 3 },
    );
  }, [branch?.id, isOnDuty]);

  // Send periodic location pings while on duty (`staff-liv` pattern)
  const pingInFlightRef = useRef(false);
  useEffect(() => {
    if (!isOnDuty || !locationTrackingEnabled) return;

    const sendPing = async (fix: GpsFix | { lat?: number; lng?: number; accuracyMeters?: number; isLocationEnabled: boolean }) => {
      if (pingInFlightRef.current) return;
      pingInFlightRef.current = true;
      try {
        const res = await sendGfenceLocationPing({
          lat: fix.lat,
          lng: fix.lng,
          isLocationEnabled: "isLocationEnabled" in fix ? fix.isLocationEnabled : true,
          accuracyMeters: fix.accuracyMeters,
        });
        if (res.autoPunchedOut) {
          setFeedback({
            kind: "warn",
            text: res.isOvertime
              ? "You were automatically punched out when leaving the branch during overtime."
              : "You were automatically punched out after staying outside the branch post-shift.",
          });
          setLiveOverrides({});
          await queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
          await queryClient.invalidateQueries({ queryKey: ["gfence-my-attendance"] });
          return;
        }
        if (res.updated) {
          setLastPingAt(new Date().toISOString());
          setLiveOverrides({
            secondsOutsideGeofence: res.secondsOutsideGeofence,
            autoPunchOutInSeconds: res.autoPunchOutInSeconds,
            isPostShift: res.isPostShift,
            isOvertime: res.isOvertime,
          });
        }
      } catch {
        // Ignore transient ping errors while offline
      } finally {
        pingInFlightRef.current = false;
      }
    };

    if (gpsRef.current) {
      void sendPing(gpsRef.current);
    }

    const minInterval = Math.min(Math.max(5000, locationPingMs), 15_000);
    const stopWatch = watchBrowserLocation(
      (fix) => {
        const next: GpsFix = {
          lat: fix.lat,
          lng: fix.lng,
          accuracyMeters: fix.accuracyMeters,
          capturedAt: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        };
        setGps(next);
        setGpsError(null);
        setPermissionDenied(false);
        void sendPing(next);
      },
      (errMsg, denied) => {
        setGpsError(errMsg);
        if (denied) {
          setPermissionDenied(true);
          void sendPing({ isLocationEnabled: false });
        }
      },
      { minIntervalMs: minInterval, minMoveMeters: 8 },
    );

    const pollId = window.setInterval(() => {
      void refetchStatus();
    }, 15_000);

    return () => {
      stopWatch();
      window.clearInterval(pollId);
    };
  }, [isOnDuty, locationTrackingEnabled, locationPingMs, queryClient, refetchStatus]);

  const punchMutation = useMutation({
    mutationFn: (payload: {
      action: "punch-in" | "punch-out" | "break-start" | "break-end";
      repunchReason?: string;
      verificationMethod?: "GEOFENCE_TAP" | "PIN";
      pin?: string;
    }) => {
      if (!gps) {
        throw new Error("Capture GPS location before punching.");
      }
      return submitGfencePunch({
        action: payload.action,
        lat: gps.lat,
        lng: gps.lng,
        accuracyMeters: gps.accuracyMeters,
        branchId: payload.action === "punch-in" ? branch?.id : undefined,
        repunchReason: payload.repunchReason,
        verificationMethod: payload.verificationMethod ?? "GEOFENCE_TAP",
        pin: payload.pin,
      });
    },
    onSuccess: (res, variables) => {
      const label =
        variables.action === "punch-in"
          ? variables.repunchReason
            ? "Punched in again"
            : "Punched in"
          : variables.action === "punch-out"
            ? "Punched out"
            : variables.action === "break-start"
              ? "Break started"
              : "Break ended";
      setFeedback({
        kind: "ok",
        text: `${label} successfully.${res?.frappeSync === "skipped_staging_guard" ? " (Staging mode)" : ""}`,
      });
      setLiveOverrides({});
      if (variables.action === "punch-in") {
        setLastPingAt(new Date().toISOString());
      }
      setPunchOutConfirmOpen(false);
      setRepunchModalOpen(false);
      setPinModalOpen(false);
      setPinInput("");
      setRepunchReason("");
      setPendingAction(null);
      queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
      queryClient.invalidateQueries({ queryKey: ["gfence-my-attendance"] });
    },
    onError: (err) => {
      setFeedback({ kind: "err", text: (err as Error).message });
    },
  });

  const needsPinPrompt = Boolean(
    (status?.punchVerification?.biometricRequired || status?.punchVerification?.faceScanRequired) &&
      status?.punchVerification?.allowPinFallback,
  );

  const executeOrPromptVerification = (
    action: "punch-in" | "punch-out",
    reason?: string,
  ) => {
    if (needsPinPrompt) {
      setPendingAction({ action, repunchReason: reason });
      setPinModalOpen(true);
      return;
    }
    punchMutation.mutate({ action, repunchReason: reason, verificationMethod: "GEOFENCE_TAP" });
  };

  const handlePrimaryPunchIn = () => {
    setFeedback(null);
    if (!gps) {
      setFeedback({ kind: "err", text: "Waiting for GPS fix. Tap refresh and allow location." });
      return;
    }
    if (gpsTooWeak) {
      setFeedback({
        kind: "warn",
        text: `GPS signal is too weak (±${gps.accuracyMeters}m > ±${maxGpsAccuracyMeters}m limit). Move near a window and tap refresh.`,
      });
      return;
    }
    if (status?.punchInBlockedByLeave) {
      setFeedback({
        kind: "warn",
        text: `Punching is blocked today (${status.punchInBlockedByLeave.status.toLowerCase()} leave).`,
      });
      return;
    }
    if (!withinPunchRange && fenceDistanceMeters != null) {
      setFeedback({
        kind: "warn",
        text: `You are ${formatDistanceMeters(fenceDistanceMeters)} away from ${branch?.name || "your branch"}. Move within ${Math.round(punchToleranceMeters)} m to punch in.`,
      });
      return;
    }
    if (isRepunch) {
      setRepunchModalOpen(true);
      return;
    }
    executeOrPromptVerification("punch-in");
  };

  const handlePrimaryPunchOut = () => {
    setFeedback(null);
    if (!gps) {
      setFeedback({ kind: "err", text: "Waiting for GPS fix before punching out." });
      return;
    }
    if (status?.rules?.punchOutInsideGeofence && !withinPunchRange && fenceDistanceMeters != null) {
      setFeedback({
        kind: "warn",
        text: `Move within ${Math.round(punchToleranceMeters)} m of ${branch?.name || "branch"} to punch out.`,
      });
      return;
    }
    setPunchOutConfirmOpen(true);
  };

  const workedDisplay = isOnDuty
    ? formatElapsedSeconds(liveWorkedSeconds)
    : formatStaticWorkedMinutes(status?.today?.minutesWorked);
  const breakDisplay = isOnDuty
    ? formatElapsedSeconds(liveBreakSeconds)
    : formatElapsedSeconds(
        (status?.today?.secondsOnBreak ?? 0) || (status?.today?.minutesOnBreak ?? 0) * 60,
      );
  const awayDisplay = isOnDuty
    ? formatAwayDuration(liveAwaySeconds)
    : formatAwayDuration(status?.today?.secondsOutsideGeofence ?? 0);
  const atBranchDisplay = isOnDuty
    ? formatAtBranchDuration(liveAtBranchSeconds)
    : formatAtBranchDuration(status?.todayMetrics?.atBranchSeconds ?? 0);

  const recordedPunchDistance = status?.today?.metrics?.punchInDistanceMeters ?? null;
  const activeDistanceDisplay =
    fenceDistanceMeters != null
      ? formatDistanceMeters(fenceDistanceMeters)
      : anchorDistanceMeters != null
        ? formatDistanceMeters(anchorDistanceMeters)
        : recordedPunchDistance != null
          ? formatDistanceMeters(recordedPunchDistance)
          : "—";

  const effectivePostShift = liveOverrides.isPostShift ?? status?.isPostShift;
  const effectiveOvertime = liveOverrides.isOvertime ?? status?.isOvertime;
  const effectiveAutoOutSec =
    liveOverrides.autoPunchOutInSeconds !== undefined
      ? liveOverrides.autoPunchOutInSeconds
      : status?.autoPunchOutInSeconds;

  const shiftStatus =
    status?.today?.status ||
    (canPunchOut ? (isOnBreak ? "ON_BREAK" : "OPEN") : "NOT_PUNCHED_IN");

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <BreadcrumbNav />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" />
            My Punch In / Punch Out
          </h1>
          <p className="text-sm text-text-secondary mt-0.5">
            {user?.full_name || user?.email} · {mainBranch?.name || defaultCompany || "Branch Unassigned"}
            {allowedBranches.length > 1 ? ` (+${allowedBranches.length - 1} visiting)` : ""} · {today}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          {status?.isVisitingShift && branch?.name && (
            <Badge variant="warning" className="text-[11px]">
              Visiting Shift · {branch.name}
            </Badge>
          )}
          {punchRes?.frappeSyncEnabled === false && (
            <Badge variant="default" className="text-[11px]">
              <ShieldCheck className="h-3 w-3 mr-1" /> Staging Safe Mode
            </Badge>
          )}
        </div>
      </div>

      {/* staff-liv Style Top Location Range Pill + Refresh */}
      {branch?.id && (
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full border text-xs font-semibold flex-1 min-w-0 ${
              gpsLoading && !gps
                ? "bg-app-bg border-border-light text-text-secondary"
                : gpsTooWeak || (!withinPunchRange && fenceDistanceMeters != null)
                  ? "bg-warning/10 border-warning/30 text-warning"
                  : gps
                    ? "bg-success/10 border-success/30 text-success"
                    : "bg-app-bg border-border-light text-text-secondary"
            }`}
          >
            <Navigation className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">
              {gpsLoading && !gps
                ? `Checking location · ${branch.name}`
                : permissionDenied
                  ? "Location permission denied · allow access and tap refresh"
                  : gps
                    ? `${
                        isWfhToday
                          ? status?.todayWfhType === "FIELD_WORK"
                            ? "Field Work"
                            : "Work from Home"
                          : withinPunchRange
                            ? "In range"
                            : "Out of range"
                      } · ${branch.name}${branch.accessType === "VISITING" ? " (Visiting)" : ""} · ${
                        fenceDistanceMeters != null
                          ? withinPunchRange
                            ? fenceDistanceMeters === 0
                              ? "Inside geofence"
                              : `${formatDistanceMeters(fenceDistanceMeters)} from edge`
                            : `${formatDistanceMeters(fenceDistanceMeters)} away`
                          : activeDistanceDisplay
                      } (±${gps.accuracyMeters}m)`
                    : gpsError || `Waiting for GPS fix · ${branch.name}`}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setFeedback(null);
              void captureGps(true);
              void refetchStatus();
            }}
            disabled={gpsLoading || statusLoading}
            className="h-10 w-10 rounded-full p-0 flex-shrink-0"
            title="Refresh GPS & attendance status"
          >
            <RefreshCw className={`h-4 w-4 ${gpsLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      )}

      {/* Alerts & Shift Phase Banners */}
      {feedback && (
        <div
          className={`rounded-[10px] px-4 py-3 text-sm flex items-center gap-2 border ${
            feedback.kind === "ok"
              ? "bg-success/10 text-success border-success/20"
              : feedback.kind === "warn"
                ? "bg-warning/10 text-warning border-warning/20"
                : "bg-error/10 text-error border-error/20"
          }`}
        >
          {feedback.kind === "ok" ? (
            <CheckCircle className="h-4 w-4 flex-shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {statusError && (
        <div className="rounded-[10px] px-4 py-3 text-sm flex items-center gap-2 border bg-warning/10 text-warning border-warning/20">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>{statusError} — Ask HR or a Director to assign your branch and geofence.</span>
        </div>
      )}

      {status?.isCrossDate && (
        <div className="rounded-[10px] px-4 py-2.5 text-xs flex items-center gap-2 border bg-error/10 text-error border-error/20">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>Open session from a previous day — punch out to close it before starting today.</span>
        </div>
      )}

      {effectivePostShift && isOnDuty && effectiveOvertime && (
        <div className="rounded-[10px] px-4 py-2.5 text-xs flex items-center gap-2 border bg-warning/10 text-warning border-warning/20">
          <Clock className="h-4 w-4 flex-shrink-0" />
          <span>
            Overtime in progress ({status?.overtimeMinutesSoFar ?? 0} min recorded). Leaving the branch will auto punch you out.
          </span>
        </div>
      )}

      {effectivePostShift && isOnDuty && !effectiveOvertime && (
        <div className="rounded-[10px] px-4 py-2.5 text-xs flex items-center gap-2 border bg-warning/10 text-warning border-warning/20">
          <Clock className="h-4 w-4 flex-shrink-0" />
          <span>
            Scheduled shift ended.
            {effectiveAutoOutSec != null
              ? ` Auto punch-out in ${formatElapsedSeconds(effectiveAutoOutSec)} while away.`
              : " Remember to punch out when finished."}
          </span>
        </div>
      )}

      {status?.rules?.hasStaffOverride && (
        <div className="rounded-[10px] px-4 py-2.5 text-xs flex items-center gap-2 border bg-primary/5 text-primary border-primary/20">
          <ShieldCheck className="h-4 w-4 flex-shrink-0" />
          <span>
            Custom attendance policy applies{status.rules.overrideReason ? `: ${status.rules.overrideReason}` : "."}
          </span>
        </div>
      )}

      {/* Main Action + Live Summary Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* GPS & Punch Control Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Live Attendance Punch</CardTitle>
            <Badge
              variant={isOnDuty ? (isOnBreak ? "warning" : "success") : status?.today?.punchOutAt ? "default" : "default"}
              className="text-[10px]"
            >
              {isOnDuty ? (isOnBreak ? "ON BREAK" : "ON DUTY") : status?.today?.punchOutAt ? "CLOSED" : "IDLE"}
            </Badge>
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
                      Signal accuracy is ±{gps.accuracyMeters}m (limit ±{maxGpsAccuracyMeters}m). Tap refresh for a sharper fix.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-warning">{gpsError || "Acquiring GPS coordinates…"}</p>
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
                  onClick={handlePrimaryPunchIn}
                  disabled={
                    !gps ||
                    gpsTooWeak ||
                    punchMutation.isPending ||
                    Boolean(statusError) ||
                    Boolean(status?.punchInBlockedByLeave) ||
                    (!withinPunchRange && fenceDistanceMeters != null)
                  }
                  className="flex-1 min-w-[150px]"
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  {punchMutation.isPending
                    ? "Submitting..."
                    : isRepunch
                      ? "Punch In Again"
                      : "Punch In"}
                </Button>
              )}

              {canPunchOut && manualBreaks && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFeedback(null);
                    punchMutation.mutate({
                      action: isOnBreak ? "break-end" : "break-start",
                      verificationMethod: "GEOFENCE_TAP",
                    });
                  }}
                  disabled={!gps || punchMutation.isPending}
                >
                  <Coffee className="h-4 w-4 mr-1.5" />
                  {isOnBreak ? "End Break" : "Start Break"}
                </Button>
              )}

              {canPunchOut && !isOnBreak && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handlePrimaryPunchOut}
                  disabled={
                    !gps ||
                    punchMutation.isPending ||
                    Boolean(
                      status?.rules?.punchOutInsideGeofence &&
                        !withinPunchRange &&
                        fenceDistanceMeters != null,
                    )
                  }
                  className="flex-1 min-w-[140px]"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  {punchMutation.isPending ? "Submitting..." : "Punch Out"}
                </Button>
              )}

              {!statusLoading && !statusError && !canPunchIn && !canPunchOut && (
                <p className="text-xs text-text-secondary">
                  Today&apos;s shift is completed{status?.today?.punchOutAt ? ` (out at ${formatIsoTime(status.today.punchOutAt)})` : ""}.
                </p>
              )}
            </div>

            {canPunchIn && (
              <p className="text-[11px] text-text-tertiary">
                {withinPunchRange
                  ? `Within geofence tolerance (${Math.round(punchToleranceMeters)} m limit${isRepunch ? " · reason required for re-punch" : ""}).`
                  : fenceDistanceMeters != null
                    ? `Move within ${Math.round(punchToleranceMeters)} m of ${branch?.name || "your branch"} to punch in.`
                    : "Waiting for GPS lock…"}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Live Summary Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Today&apos;s Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* 3 Live Ticking Counters matching staff-liv */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-[8px] border border-border-light bg-app-bg p-2.5">
                <p className="text-text-tertiary flex items-center justify-between">
                  <span>Worked</span>
                  {isOnDuty && !isOnBreak && (
                    <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  )}
                </p>
                <p className="text-sm font-bold text-text-primary mt-1 font-mono">{workedDisplay}</p>
              </div>
              <div className="rounded-[8px] border border-border-light bg-app-bg p-2.5">
                <p className="text-text-tertiary flex items-center justify-between">
                  <span>Break</span>
                  {isOnBreak && (
                    <span className="h-2 w-2 rounded-full bg-warning animate-pulse" />
                  )}
                </p>
                <p className="text-sm font-bold text-text-primary mt-1 font-mono">{breakDisplay}</p>
              </div>
              <div className="rounded-[8px] border border-border-light bg-app-bg p-2.5">
                <p className="text-text-tertiary">Away</p>
                <p className="text-sm font-bold text-text-primary mt-1 font-mono">{awayDisplay}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-[8px] border border-border-light p-2.5">
                <p className="text-text-tertiary">Punch In</p>
                <p className="text-sm font-semibold text-text-primary mt-0.5">
                  {formatIsoTime(livePunchInAt)}
                </p>
              </div>
              <div className="rounded-[8px] border border-border-light p-2.5">
                <p className="text-text-tertiary">Punch Out</p>
                <p className="text-sm font-semibold text-text-primary mt-0.5">
                  {formatIsoTime(status?.today?.punchOutAt)}
                </p>
              </div>
              <div className="rounded-[8px] border border-border-light p-2.5">
                <p className="text-text-tertiary">At Branch</p>
                <p className="text-sm font-semibold text-text-primary mt-0.5 font-mono">
                  {atBranchDisplay}
                </p>
              </div>
              <div className="rounded-[8px] border border-border-light p-2.5">
                <p className="text-text-tertiary">Geofence Distance</p>
                <p className="text-sm font-semibold text-text-primary mt-0.5">
                  {gpsLoading && !gps ? "Locating…" : activeDistanceDisplay}
                </p>
              </div>
            </div>

            {todaySchedule && (
              <p className="text-[11px] text-text-tertiary text-center">
                Today&apos;s Schedule:{" "}
                {todaySchedule.isWorking
                  ? `${todaySchedule.startTime} – ${todaySchedule.endTime}`
                  : "Off Day"}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Live Branch Geofence Map Preview */}
      {mapPreviewBranch && (mapPreviewBranch.lat != null || (mapPreviewFence?.polygon?.length ?? 0) > 0) && (
        <Card>
          <CardHeader className="space-y-2 pb-3">
            <div className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">
                Branch Geofence Map{mapPreviewBranch.name ? ` · ${mapPreviewBranch.name}` : ""}
              </CardTitle>
              <div className="flex items-center gap-3 text-[11px] text-text-secondary">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Boundary
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />{" "}
                  {gps ? "You (live)" : "Waiting GPS"}
                </span>
              </div>
            </div>

            {allowedBranches.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {allowedBranches.map((ab) => {
                  const active = (mapPreviewBranch.id ?? "") === (ab.id ?? "");
                  const evalEntry = branchEvaluations.find((e) => e.branch.id === ab.id);
                  return (
                    <button
                      key={ab.id ?? ab.name}
                      type="button"
                      onClick={() => setSelectedMapBranchId(ab.id ?? null)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                        active
                          ? "bg-primary text-white border-primary"
                          : "bg-app-bg text-text-secondary border-border-light hover:border-primary/40"
                      }`}
                    >
                      <span>{ab.accessType === "MAIN" ? "Main" : "Visiting"} · {ab.name}</span>
                      {evalEntry?.dist != null && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                            active
                              ? "bg-white/20 text-white"
                              : evalEntry.inRange
                                ? "bg-success/15 text-success"
                                : "bg-surface text-text-tertiary"
                          }`}
                        >
                          {formatDistanceMeters(evalEntry.dist)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </CardHeader>
          <CardContent>
            <GoogleGeofenceMapPicker
              readOnly
              lat={mapPreviewFence?.centerLat ?? mapPreviewBranch.lat ?? null}
              lng={mapPreviewFence?.centerLng ?? mapPreviewBranch.lng ?? null}
              radiusMeters={mapPreviewFence?.radiusMeters ?? 150}
              boundaryType={mapPreviewFence?.boundaryType ?? "CIRCLE"}
              polygon={mapPreviewFence?.polygon ?? []}
              userLat={gps?.lat ?? null}
              userLng={gps?.lng ?? null}
              height={260}
            />
          </CardContent>
        </Card>
      )}

      {/* Expandable Shift Details (Sessions, Breaks, Weekly Schedule) */}
      {(status?.sessions?.length || status?.breaks?.length || status?.effectiveSchedule?.length) ? (
        <Card>
          <CardHeader className="py-3">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="w-full flex items-center justify-between text-sm font-semibold text-text-primary"
            >
              <span>Shift Sessions, Breaks & Schedule</span>
              {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </CardHeader>
          {showDetails && (
            <CardContent className="space-y-4 pt-0 text-xs">
              {(status.sessions?.length ?? 0) > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold text-text-secondary">Today&apos;s Sessions</p>
                  <div className="space-y-1.5">
                    {status.sessions!.map((s) => (
                      <div
                        key={s.sessionIndex}
                        className="rounded-[8px] border border-border-light bg-app-bg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="font-medium text-text-primary">
                          Session {s.sessionIndex + 1}
                          {s.isRepunch ? " (Re-punch)" : ""}: {formatIsoTime(s.punchInAt)} →{" "}
                          {s.punchOutAt ? formatIsoTime(s.punchOutAt) : "Open"}
                        </span>
                        <span className="text-text-secondary">
                          {s.punchOutAt && s.minutesWorked != null
                            ? formatStaticWorkedMinutes(s.minutesWorked)
                            : "In progress"}
                        </span>
                        {s.repunchReason && (
                          <p className="w-full text-[11px] text-warning">Reason: {s.repunchReason}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(status.breaks?.length ?? 0) > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold text-text-secondary">Breaks</p>
                  <div className="flex flex-wrap gap-2">
                    {status.breaks!.map((b, idx) => (
                      <Badge key={`${b.startedAt}-${idx}`} variant="default" className="text-[11px]">
                        {formatIsoTime(b.startedAt)} → {b.endedAt ? formatIsoTime(b.endedAt) : "Active"}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {(status.effectiveSchedule?.length ?? 0) > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold text-text-secondary">
                    Weekly Schedule ({status.scheduleSource || "TENANT"})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                    {status.effectiveSchedule!.map((d) => (
                      <div
                        key={d.weekday}
                        className="rounded-[8px] border border-border-light bg-app-bg p-2 text-center"
                      >
                        <p className="font-semibold text-text-primary">{WEEKDAY_NAMES[d.weekday] ?? d.weekday}</p>
                        <p className="text-[11px] text-text-secondary mt-0.5">
                          {d.isWorking ? `${d.startTime}–${d.endTime}` : "Off"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      ) : null}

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
                    <th className="py-2 pr-4">Worked</th>
                    <th className="py-2">Distance</th>
                  </tr>
                </thead>
                <tbody>
                  {myHistoryRes!.records.map((r) => (
                    <tr key={r.id} className="border-b border-border-light/60">
                      <td className="py-2 pr-4 font-medium text-text-primary">{r.workDate}</td>
                      <td className="py-2 pr-4 text-text-secondary">{r.branch?.name || "—"}</td>
                      <td className="py-2 pr-4">
                        <Badge
                          variant={r.status === "COMPLETED" ? "success" : "warning"}
                          className="text-[10px]"
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">{formatIsoTime(r.punchInAt)}</td>
                      <td className="py-2 pr-4 text-text-secondary">{formatIsoTime(r.punchOutAt)}</td>
                      <td className="py-2 pr-4 text-text-secondary">
                        {formatStaticWorkedMinutes(r.minutesWorked)}
                      </td>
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

      {/* Self-Service Leave & WFH Requests */}
      <GfenceStaffRequestsCard
        gps={gps ? { lat: gps.lat, lng: gps.lng } : null}
        dutyStart={todaySchedule?.isWorking ? todaySchedule.startTime : "09:00"}
        dutyEnd={todaySchedule?.isWorking ? todaySchedule.endTime : "18:00"}
      />

      {/* Re-Punch Reason Modal */}
      {repunchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-[16px] bg-surface border border-border-light p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text-primary">Re-Punch Reason Required</h3>
              <button
                type="button"
                onClick={() => {
                  setRepunchModalOpen(false);
                  setRepunchReason("");
                }}
                className="text-text-tertiary hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-text-secondary">
              Enter why you are punching in again today (at least 3 characters).
            </p>
            <textarea
              rows={3}
              maxLength={500}
              value={repunchReason}
              onChange={(e) => setRepunchReason(e.target.value)}
              placeholder="e.g. Returned for afternoon shift / punched out accidentally"
              className="w-full rounded-[10px] border border-border-input bg-surface px-3 py-2 text-sm text-text-primary"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRepunchModalOpen(false);
                  setRepunchReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={repunchReason.trim().length < 3 || punchMutation.isPending}
                onClick={() => executeOrPromptVerification("punch-in", repunchReason.trim())}
              >
                Confirm & Punch In
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Punch Out Confirmation Modal */}
      {punchOutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-[16px] bg-surface border border-border-light p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text-primary">Punch Out Now?</h3>
              <button
                type="button"
                onClick={() => setPunchOutConfirmOpen(false)}
                className="text-text-tertiary hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-text-secondary">
              You have worked <strong className="text-text-primary">{workedDisplay}</strong> so far. Confirm if you want to end your current shift.
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPunchOutConfirmOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={punchMutation.isPending}
                onClick={() => executeOrPromptVerification("punch-out")}
              >
                {punchMutation.isPending ? "Submitting..." : "Confirm Punch Out"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 6-Digit Punch PIN Modal (when required by policy) */}
      {pinModalOpen && pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xs rounded-[16px] bg-surface border border-border-light p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text-primary flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-primary" /> Enter Punch PIN
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPinModalOpen(false);
                  setPendingAction(null);
                  setPinInput("");
                }}
                className="text-text-tertiary hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit PIN"
              className="w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-center tracking-widest font-mono text-sm text-text-primary"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPinModalOpen(false);
                  setPendingAction(null);
                  setPinInput("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={pinInput.length !== 6 || punchMutation.isPending}
                onClick={() =>
                  punchMutation.mutate({
                    action: pendingAction.action,
                    repunchReason: pendingAction.repunchReason,
                    verificationMethod: "PIN",
                    pin: pinInput,
                  })
                }
              >
                Verify & Submit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
