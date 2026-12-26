"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Laptop, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  cancelGfenceMyRequest,
  getGfenceLocalDate,
  getGfenceMyRequests,
  submitGfenceLeaveRequest,
  submitGfenceWfhRequest,
} from "@/lib/api/gfence";

interface GfenceStaffRequestsCardProps {
  gps: { lat: number; lng: number } | null;
  dutyStart?: string;
  dutyEnd?: string;
  onStatusChanged?: () => void;
}

function statusVariant(status: string): "success" | "warning" | "error" | "default" {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "error";
  if (status === "PENDING") return "warning";
  return "default";
}

export function GfenceStaffRequestsCard({
  gps,
  dutyStart = "09:00",
  dutyEnd = "18:00",
  onStatusChanged,
}: GfenceStaffRequestsCardProps) {
  const queryClient = useQueryClient();
  const [todayStr] = useState(() => getGfenceLocalDate());
  const [formMode, setFormMode] = useState<"none" | "leave" | "wfh">("none");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Leave form state
  const [leaveDate, setLeaveDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [leaveType, setLeaveType] = useState<"PAID" | "CASUAL" | "MEDICAL" | "LOP" | "COMP_OFF">("PAID");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySlot, setHalfDaySlot] = useState<"FIRST_HALF" | "SECOND_HALF">("FIRST_HALF");
  const [leaveReason, setLeaveReason] = useState("");

  // WFH form state
  const [wfhDate, setWfhDate] = useState(todayStr);
  const [wfhType, setWfhType] = useState<"WFH" | "FIELD_WORK">("WFH");
  const [wfhReason, setWfhReason] = useState("");
  const [attachGps, setAttachGps] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ["gfence-my-requests"],
    queryFn: getGfenceMyRequests,
    retry: false,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["gfence-my-requests"] });
    queryClient.invalidateQueries({ queryKey: ["gfence-my-punch"] });
    onStatusChanged?.();
  };

  const leaveMut = useMutation({
    mutationFn: () =>
      submitGfenceLeaveRequest({
        leaveDate,
        toDate: !isHalfDay && toDate >= leaveDate ? toDate : undefined,
        dutyStartTime: dutyStart,
        dutyEndTime: dutyEnd,
        leaveType,
        isHalfDay,
        halfDaySlot: isHalfDay ? halfDaySlot : undefined,
        reason: leaveReason.trim() || undefined,
      }),
    onSuccess: () => {
      setFeedback({ kind: "ok", text: "Leave request submitted to G-Fence staging." });
      setLeaveReason("");
      setFormMode("none");
      invalidateAll();
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const wfhMut = useMutation({
    mutationFn: () => {
      if (attachGps && !gps) {
        throw new Error("GPS fix not captured yet. Refresh location or uncheck 'Attach current GPS'.");
      }
      return submitGfenceWfhRequest({
        wfhDate,
        type: wfhType,
        wfhLatitude: attachGps && gps ? gps.lat : undefined,
        wfhLongitude: attachGps && gps ? gps.lng : undefined,
        reason: wfhReason.trim() || undefined,
      });
    },
    onSuccess: () => {
      setFeedback({ kind: "ok", text: `${wfhType === "FIELD_WORK" ? "Field Work" : "WFH"} request submitted.` });
      setWfhReason("");
      setFormMode("none");
      invalidateAll();
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const cancelMut = useMutation({
    mutationFn: ({ kind, id }: { kind: "leave" | "wfh"; id: string }) =>
      cancelGfenceMyRequest(kind, id),
    onSuccess: () => {
      setFeedback({ kind: "ok", text: "Request cancelled." });
      invalidateAll();
    },
    onError: (err) => setFeedback({ kind: "err", text: (err as Error).message }),
  });

  const bal = data?.summary?.balance;
  const leaveList = data?.leaveRequests ?? [];
  const wfhList = data?.wfhRequests ?? [];

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <CardTitle className="text-base">My Leave & WFH Requests</CardTitle>
          {bal && (
            <p className="text-xs text-text-secondary mt-0.5">
              Available: <strong className="text-text-primary">{bal.available ?? 0}</strong> d · Taken:{" "}
              <strong>{bal.taken ?? 0}</strong> d · Pending: <strong>{bal.pending ?? 0}</strong> d · Comp-Off:{" "}
              <strong>{bal.compOffCredits ?? 0}</strong>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={formMode === "leave" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setFeedback(null);
              setFormMode(formMode === "leave" ? "none" : "leave");
            }}
          >
            <CalendarDays className="h-3.5 w-3.5 mr-1.5" />
            Apply Leave
          </Button>
          <Button
            type="button"
            variant={formMode === "wfh" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setFeedback(null);
              setFormMode(formMode === "wfh" ? "none" : "wfh");
            }}
          >
            <Laptop className="h-3.5 w-3.5 mr-1.5" />
            WFH / Field Work
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {feedback && (
          <p
            className={`text-xs rounded-[8px] px-3 py-2 border ${
              feedback.kind === "ok"
                ? "bg-success/10 text-success border-success/20"
                : "bg-error/10 text-error border-error/20"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {formMode === "leave" && (
          <div className="rounded-[10px] border border-border-light bg-app-bg p-3.5 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="font-medium text-text-secondary">From Date</label>
                <Input
                  type="date"
                  value={leaveDate}
                  onChange={(e) => {
                    setLeaveDate(e.target.value);
                    if (toDate < e.target.value) setToDate(e.target.value);
                  }}
                  className="mt-1"
                />
              </div>
              {!isHalfDay && (
                <div>
                  <label className="font-medium text-text-secondary">To Date</label>
                  <Input
                    type="date"
                    min={leaveDate}
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
              )}
              <div>
                <label className="font-medium text-text-secondary">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as typeof leaveType)}
                  className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-xs text-text-primary"
                >
                  <option value="PAID">Paid Leave</option>
                  <option value="CASUAL">Casual Leave</option>
                  <option value="MEDICAL">Medical Leave</option>
                  <option value="LOP">Loss of Pay (LOP)</option>
                  <option value="COMP_OFF">Comp Off</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-text-primary">
                <input
                  type="checkbox"
                  checked={isHalfDay}
                  onChange={(e) => setIsHalfDay(e.target.checked)}
                  className="h-4 w-4 rounded accent-primary"
                />
                <span>Half Day</span>
              </label>
              {isHalfDay && (
                <select
                  value={halfDaySlot}
                  onChange={(e) => setHalfDaySlot(e.target.value as typeof halfDaySlot)}
                  className="h-9 rounded-[8px] border border-border-input bg-surface px-2.5 text-xs text-text-primary"
                >
                  <option value="FIRST_HALF">First Half</option>
                  <option value="SECOND_HALF">Second Half</option>
                </select>
              )}
            </div>

            <div>
              <label className="font-medium text-text-secondary">Reason (optional)</label>
              <Input
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Reason for leave"
                className="mt-1"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setFormMode("none")}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => leaveMut.mutate()}
                disabled={leaveMut.isPending || !leaveDate}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                {leaveMut.isPending ? "Submitting..." : "Submit Leave"}
              </Button>
            </div>
          </div>
        )}

        {formMode === "wfh" && (
          <div className="rounded-[10px] border border-border-light bg-app-bg p-3.5 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-medium text-text-secondary">Date</label>
                <Input
                  type="date"
                  value={wfhDate}
                  onChange={(e) => setWfhDate(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="font-medium text-text-secondary">Work Mode</label>
                <select
                  value={wfhType}
                  onChange={(e) => setWfhType(e.target.value as typeof wfhType)}
                  className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-xs text-text-primary"
                >
                  <option value="WFH">Work from Home</option>
                  <option value="FIELD_WORK">Field Work / On-Site Visit</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-text-primary">
              <input
                type="checkbox"
                checked={attachGps}
                onChange={(e) => setAttachGps(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>
                Register current GPS coordinates for remote punch verification{" "}
                {gps ? `(${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)})` : "(GPS not captured)"}
              </span>
            </label>

            <div>
              <label className="font-medium text-text-secondary">Reason (optional)</label>
              <Input
                value={wfhReason}
                onChange={(e) => setWfhReason(e.target.value)}
                placeholder="Reason for WFH / field work"
                className="mt-1"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setFormMode("none")}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => wfhMut.mutate()}
                disabled={wfhMut.isPending || !wfhDate}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                {wfhMut.isPending ? "Submitting..." : "Submit Request"}
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="text-xs text-text-secondary">Loading leave & WFH requests…</p>
        ) : leaveList.length === 0 && wfhList.length === 0 ? (
          <p className="text-xs text-text-tertiary">No leave or WFH requests submitted yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {leaveList.slice(0, 8).map((lr) => (
              <div
                key={lr.id}
                className="rounded-[8px] border border-border-light p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-text-primary">
                    Leave · {lr.leaveDate}
                    {lr.toDate && lr.toDate !== lr.leaveDate ? ` → ${lr.toDate}` : ""}{" "}
                    <span className="text-text-tertiary">
                      ({lr.leaveType} · {lr.totalDays}d{lr.isHalfDay ? " half" : ""})
                    </span>
                  </p>
                  {lr.reason && <p className="text-[11px] text-text-secondary">{lr.reason}</p>}
                  {lr.reviewNote && (
                    <p className="text-[11px] text-text-tertiary">HR note: {lr.reviewNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(lr.status)} className="text-[10px]">
                    {lr.status}
                  </Badge>
                  {(lr.status === "PENDING" || lr.status === "APPROVED") && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => cancelMut.mutate({ kind: "leave", id: lr.id })}
                      disabled={cancelMut.isPending}
                      title="Cancel leave request"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-error" />
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {wfhList.slice(0, 6).map((w) => (
              <div
                key={w.id}
                className="rounded-[8px] border border-border-light p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-text-primary">
                    {w.type === "FIELD_WORK" ? "Field Work" : "WFH"} · {w.wfhDate}
                  </p>
                  {w.reason && <p className="text-[11px] text-text-secondary">{w.reason}</p>}
                  {w.reviewNote && (
                    <p className="text-[11px] text-text-tertiary">HR note: {w.reviewNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(w.status)} className="text-[10px]">
                    {w.status}
                  </Badge>
                  {(w.status === "PENDING" || w.status === "APPROVED") && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => cancelMut.mutate({ kind: "wfh", id: w.id })}
                      disabled={cancelMut.isPending}
                      title="Cancel WFH request"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-error" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
