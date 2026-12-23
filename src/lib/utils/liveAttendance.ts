export interface LiveAttendanceBreakInput {
  punchInAt: string | Date | null | undefined;
  secondsOnBreak?: number;
  minutesOnBreak?: number;
  activeBreakStartedAt?: string | Date | null;
  punchOutAt?: string | Date | null;
  closedMinutesWorked?: number;
}

function completedBreakSeconds(secondsOnBreak?: number, minutesOnBreak?: number): number {
  if (secondsOnBreak != null && secondsOnBreak > 0) return Math.max(0, secondsOnBreak);
  return Math.max(0, minutesOnBreak ?? 0) * 60;
}

function toMs(value: string | Date | null | undefined): number | null {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/** Calculate cumulative break seconds including any currently active break. */
export function computeLiveBreakSeconds(
  secondsOnBreak: number | undefined,
  activeBreakStartedAt: string | Date | null | undefined,
  nowMs = Date.now(),
  minutesOnBreak?: number,
): number {
  const completedSeconds = completedBreakSeconds(secondsOnBreak, minutesOnBreak);
  const breakStartMs = toMs(activeBreakStartedAt);
  const activeBreakSeconds =
    breakStartMs != null ? Math.max(0, Math.floor((nowMs - breakStartMs) / 1000)) : 0;
  return completedSeconds + activeBreakSeconds;
}

/** Calculate raw live worked seconds for an open shift (excluding breaks). */
export function computeLiveWorkedSeconds(
  input: LiveAttendanceBreakInput,
  nowMs = Date.now(),
): number {
  if (!input.punchOutAt) {
    const punchInMs = toMs(input.punchInAt);
    if (punchInMs == null) return 0;

    const currentSessionSeconds = Math.max(0, Math.floor((nowMs - punchInMs) / 1000));
    const closedSeconds = Math.max(0, (input.closedMinutesWorked ?? 0) * 60);
    const breakSeconds = computeLiveBreakSeconds(
      input.secondsOnBreak,
      input.activeBreakStartedAt,
      nowMs,
      input.minutesOnBreak,
    );
    return Math.max(0, closedSeconds + currentSessionSeconds - breakSeconds);
  }

  return Math.max(0, (input.closedMinutesWorked ?? 0) * 60);
}

/** Away seconds beyond the daily paid away allowance. */
export function unpaidAwaySeconds(
  awaySeconds: number,
  paidAwayMinutesPerDay: number,
): number {
  const cap = Math.max(0, Math.floor(paidAwayMinutesPerDay)) * 60;
  return Math.max(0, Math.floor(awaySeconds) - cap);
}

/** Deduct unpaid away seconds from raw worked seconds. */
export function applyPaidAwayToWorkedSeconds(
  rawWorkedSeconds: number,
  awaySeconds: number,
  paidAwayMinutesPerDay: number,
): number {
  return Math.max(
    0,
    Math.floor(rawWorkedSeconds) - unpaidAwaySeconds(awaySeconds, paidAwayMinutesPerDay),
  );
}

/** Format total seconds as `1h 23m 45s`, `12m 30s`, or `45s`. */
export function formatElapsedSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** Format a finalized minute count (`0m 0s`, `45m 0s`, `2h 10m 0s`). */
export function formatStaticWorkedMinutes(minutes: number | null | undefined): string {
  const total = Math.max(0, Math.floor(minutes ?? 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0) return `${h}h ${m}m 0s`;
  return `${m}m 0s`;
}

export function formatAwayDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0s";
  return formatElapsedSeconds(totalSeconds);
}

export function formatAtBranchDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0s";
  const safe = Math.floor(totalSeconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}
