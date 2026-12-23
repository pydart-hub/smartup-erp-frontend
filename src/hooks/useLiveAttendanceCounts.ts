"use client";

import { useEffect, useMemo, useState } from "react";
import {
  applyPaidAwayToWorkedSeconds,
  computeLiveBreakSeconds,
  computeLiveWorkedSeconds,
} from "@/lib/utils/liveAttendance";

const MAX_PENDING_AWAY_SECONDS = 300;

export interface LiveAttendanceInput {
  active: boolean;
  punchInAt: string | null | undefined;
  secondsOutsideGeofence: number;
  lastLocationPingAt?: string | null | undefined;
  currentlyOutside: boolean;
  scheduledStartTime?: string | null;
  scheduledEndTime?: string | null;
  overtimeEligibleSince?: string | null;
  secondsOnBreak?: number;
  minutesOnBreak?: number;
  activeBreakStartedAt?: string | null;
  punchOutAt?: string | null;
  closedMinutesWorked?: number;
  paidAwayMinutesPerDay?: number;
}

function getScheduledDurationSeconds(
  start: string | null | undefined,
  end: string | null | undefined,
): number | null {
  if (!start || !end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if (
    !Number.isFinite(sh) ||
    !Number.isFinite(sm) ||
    !Number.isFinite(eh) ||
    !Number.isFinite(em)
  ) {
    return null;
  }
  let diffMinutes = eh * 60 + em - (sh * 60 + sm);
  if (diffMinutes < 0) diffMinutes += 24 * 60;
  return diffMinutes * 60;
}

function scheduledEndToday(time: string | null | undefined): number | null {
  if (!time) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d.getTime();
}

/** Tick every second while active. */
export function useLiveTick(active: boolean): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  return nowMs;
}

/** Compute live elapsed worked seconds ticking every second while active. */
export function useLiveElapsedSeconds(
  punchInAt: string | null | undefined,
  active: boolean,
  secondsOnBreak = 0,
  activeBreakStartedAt: string | null | undefined = null,
  punchOutAt: string | null | undefined = null,
  closedMinutesWorked = 0,
  minutesOnBreak = 0,
): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!active || !punchInAt) {
      setSeconds(0);
      return;
    }

    const tick = () => {
      setSeconds(
        computeLiveWorkedSeconds({
          punchInAt,
          punchOutAt,
          secondsOnBreak,
          minutesOnBreak,
          activeBreakStartedAt,
          closedMinutesWorked,
        }),
      );
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [
    active,
    punchInAt,
    secondsOnBreak,
    minutesOnBreak,
    activeBreakStartedAt,
    punchOutAt,
    closedMinutesWorked,
  ]);

  return seconds;
}

/**
 * Live 1-second attendance counters matching `staff-liv` (worked, break, away, at branch, overtime).
 */
export function useLiveAttendanceCounts(input: LiveAttendanceInput) {
  const now = useLiveTick(input.active);
  const rawWorkedSeconds = useLiveElapsedSeconds(
    input.punchInAt,
    input.active,
    input.secondsOnBreak ?? 0,
    input.activeBreakStartedAt,
    input.punchOutAt,
    input.closedMinutesWorked ?? 0,
    input.minutesOnBreak ?? 0,
  );

  const pendingAwaySeconds = useMemo(() => {
    if (!input.active || !input.currentlyOutside || !input.lastLocationPingAt) {
      return 0;
    }
    const elapsed = Math.floor((now - new Date(input.lastLocationPingAt).getTime()) / 1000);
    return Math.min(Math.max(0, elapsed), MAX_PENDING_AWAY_SECONDS);
  }, [input.active, input.currentlyOutside, input.lastLocationPingAt, now]);

  const liveBreakSeconds = useMemo(
    () =>
      input.active
        ? computeLiveBreakSeconds(
            input.secondsOnBreak,
            input.activeBreakStartedAt,
            now,
            input.minutesOnBreak,
          )
        : computeLiveBreakSeconds(input.secondsOnBreak, null, now, input.minutesOnBreak),
    [input.active, input.secondsOnBreak, input.minutesOnBreak, input.activeBreakStartedAt, now],
  );

  const onActiveBreak = Boolean(input.active && input.activeBreakStartedAt);
  const liveAwaySeconds = input.secondsOutsideGeofence + pendingAwaySeconds;
  const paidAwayMinutes = input.paidAwayMinutesPerDay ?? 10;
  const liveWorkedSeconds = applyPaidAwayToWorkedSeconds(
    rawWorkedSeconds,
    liveAwaySeconds,
    paidAwayMinutes,
  );
  const liveAtBranchSeconds = Math.max(0, liveWorkedSeconds - liveAwaySeconds);

  const overtimeEligibleAt = input.overtimeEligibleSince
    ? new Date(input.overtimeEligibleSince).getTime()
    : null;
  const scheduledDurationSeconds = useMemo(
    () => getScheduledDurationSeconds(input.scheduledStartTime, input.scheduledEndTime),
    [input.scheduledStartTime, input.scheduledEndTime],
  );

  const liveOvertimeSeconds = useMemo(() => {
    let seconds =
      input.active && overtimeEligibleAt != null && !onActiveBreak
        ? Math.max(0, Math.floor((now - overtimeEligibleAt) / 1000))
        : input.active && overtimeEligibleAt == null && input.scheduledEndTime
          ? (() => {
              const scheduledEndAt = scheduledEndToday(input.scheduledEndTime);
              return scheduledEndAt != null && !onActiveBreak
                ? Math.max(0, Math.floor((now - scheduledEndAt) / 1000))
                : 0;
            })()
          : 0;

    if (scheduledDurationSeconds != null) {
      const excess = Math.max(0, liveWorkedSeconds - scheduledDurationSeconds);
      seconds = Math.min(seconds, excess);
    }
    return seconds;
  }, [
    input.active,
    overtimeEligibleAt,
    onActiveBreak,
    input.scheduledEndTime,
    now,
    liveWorkedSeconds,
    scheduledDurationSeconds,
  ]);

  return {
    liveWorkedSeconds,
    liveBreakSeconds,
    liveAwaySeconds,
    liveAtBranchSeconds,
    liveOvertimeSeconds,
    pendingAwaySeconds,
    onActiveBreak,
  };
}
