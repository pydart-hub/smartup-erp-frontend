export interface VisitingSessionLike {
  branch?: string;
  is_visiting?: boolean | number;
}

/** Shorten branch display names by stripping the "Smart Up " prefix. */
export function formatShortBranchName(branch?: string | null): string {
  if (!branch) return "";
  return branch.replace("Smart Up ", "").replace("Smart Up", "HQ").trim();
}

/**
 * Determine the visiting branch label for a specific session in a day's sessions list.
 * Returns the shortened visiting branch name if this session is visiting, or "" otherwise.
 */
export function getSessionVisitingBranch(
  session: VisitingSessionLike,
  allSessions: VisitingSessionLike[] | undefined,
  dayVisitingBranch?: string | null
): string {
  const isExplicitVisiting = session.is_visiting === 1 || session.is_visiting === true;
  if (isExplicitVisiting) {
    return formatShortBranchName(session.branch || dayVisitingBranch);
  }

  // Legacy fallback: if no session has is_visiting set, match by branch name
  const anyExplicit = allSessions?.some((s) => s.is_visiting === 1 || s.is_visiting === true);
  if (!anyExplicit && dayVisitingBranch && session.branch && session.branch === dayVisitingBranch) {
    return formatShortBranchName(session.branch);
  }

  return "";
}

/**
 * Determine whether the day-level visiting suffix/badge is still needed
 * (true when there are <= 1 sessions or when no session in a multi-session day matched).
 */
export function getUnmatchedDayVisitingBranch(
  sessions: VisitingSessionLike[] | undefined,
  dayVisitingBranch?: string | null
): string {
  if (!dayVisitingBranch) return "";
  if (sessions && sessions.length > 1) {
    const anyMatched = sessions.some((s) => Boolean(getSessionVisitingBranch(s, sessions, dayVisitingBranch)));
    if (anyMatched) return "";
  }
  return formatShortBranchName(dayVisitingBranch);
}
