"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getGfenceAttendance, getGfenceLocalDate, type GfenceAttendanceRecord } from "@/lib/api/gfence";
import {
  applyPaidAwayToWorkedSeconds,
  computeLiveBreakSeconds,
  computeLiveWorkedSeconds,
  formatAtBranchDuration,
  formatAwayDuration,
  formatElapsedSeconds,
  formatStaticWorkedMinutes,
} from "@/lib/utils/liveAttendance";
import { useLiveTick } from "@/hooks/useLiveAttendanceCounts";

function formatIsoTime(val?: string | null): string {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function isRecordOpen(r: GfenceAttendanceRecord): boolean {
  return Boolean(r.punchInAt && !r.punchOutAt && r.status === "OPEN");
}

export function GfenceLiveCheckinsCard() {
  const [todayIst] = useState(() => getGfenceLocalDate());
  const [selectedDate, setSelectedDate] = useState(() => getGfenceLocalDate());

  const { data: attRes, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["gfence-attendance-admin", selectedDate],
    queryFn: () => getGfenceAttendance({ from: selectedDate, to: selectedDate, limit: 200 }),
    refetchInterval: selectedDate === todayIst ? 15_000 : false,
    retry: false,
  });

  const records = attRes?.records ?? [];
  const hasOpenShift = useMemo(() => records.some(isRecordOpen), [records]);
  const nowMs = useLiveTick(hasOpenShift);
  const paidAwayMin = attRes?.paidAwayMinutesPerDay ?? 10;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base">Organization G-Fence Check-Ins</CardTitle>
          {hasOpenShift && (
            <Badge variant="success" className="text-[10px]">
              Live
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-text-secondary" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-9 rounded-[8px] border border-border-input bg-surface px-2.5 text-xs text-text-primary"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-xs text-text-secondary">Loading G-Fence attendance…</p>
        ) : records.length === 0 ? (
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
                  <th className="py-2 pr-4">Break</th>
                  <th className="py-2 pr-4">At Branch / Away</th>
                  <th className="py-2">Distance</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => {
                  const open = isRecordOpen(r);
                  const anchorIn = r.openSessionPunchInAt ?? r.punchInAt;
                  const closedMin =
                    open && r.openSessionPunchInAt && r.sessionCount > 1 ? r.minutesWorked : 0;

                  const workedText = open
                    ? formatElapsedSeconds(
                        applyPaidAwayToWorkedSeconds(
                          computeLiveWorkedSeconds(
                            {
                              punchInAt: anchorIn,
                              punchOutAt: r.punchOutAt,
                              closedMinutesWorked: closedMin,
                              secondsOnBreak: r.secondsOnBreak ?? 0,
                              minutesOnBreak: r.minutesOnBreak ?? 0,
                              activeBreakStartedAt: r.isOnBreak ? r.activeBreakStartedAt : null,
                            },
                            nowMs,
                          ),
                          r.secondsOutsideGeofence ?? 0,
                          paidAwayMin,
                        ),
                      )
                    : formatStaticWorkedMinutes(r.minutesWorked);

                  const breakSec = open
                    ? computeLiveBreakSeconds(
                        r.secondsOnBreak ?? 0,
                        r.isOnBreak ? r.activeBreakStartedAt : null,
                        nowMs,
                        r.minutesOnBreak,
                      )
                    : (r.secondsOnBreak ?? 0) || (r.minutesOnBreak ?? 0) * 60;

                  return (
                    <tr key={r.id} className="border-b border-border-light/60">
                      <td className="py-2 pr-4">
                        <p className="font-medium text-text-primary">{r.user.fullName}</p>
                        <p className="text-[11px] text-text-tertiary">{r.user.email}</p>
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{r.branch?.name || "—"}</span>
                          {r.isVisiting && (
                            <Badge variant="warning" className="text-[10px]">
                              Visiting
                            </Badge>
                          )}
                        </div>
                        {r.isVisiting && r.mainBranchName && (
                          <p className="text-[10px] text-text-tertiary">
                            Main: {r.mainBranchName}
                          </p>
                        )}
                      </td>
                      <td className="py-2 pr-4">
                        <Badge
                          variant={r.status === "COMPLETED" ? "success" : "warning"}
                          className="text-[10px]"
                        >
                          {r.isOnBreak ? "ON BREAK" : r.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-text-secondary">{formatIsoTime(anchorIn)}</td>
                      <td className="py-2 pr-4 text-text-secondary">
                        {formatIsoTime(r.punchOutAt)}
                      </td>
                      <td className="py-2 pr-4 font-mono font-medium text-text-primary">
                        {workedText}
                      </td>
                      <td className="py-2 pr-4 font-mono text-text-secondary">
                        {formatElapsedSeconds(breakSec)}
                      </td>
                      <td className="py-2 pr-4 font-mono text-text-secondary">
                        {formatAtBranchDuration(r.atBranchSeconds ?? 0)} /{" "}
                        {formatAwayDuration(r.secondsOutsideGeofence ?? 0)}
                      </td>
                      <td className="py-2 text-text-secondary">
                        {r.punchInDistanceMeters != null
                          ? `${Math.round(r.punchInDistanceMeters)} m`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
