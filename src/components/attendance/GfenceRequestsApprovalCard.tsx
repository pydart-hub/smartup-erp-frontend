"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, RefreshCw, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getGfenceAdminRequests, reviewGfenceRequest } from "@/lib/api/gfence";

interface GfenceRequestsApprovalCardProps {
  onFeedback?: (msg: { kind: "ok" | "err"; text: string }) => void;
}

function badgeTone(status: string): "success" | "warning" | "error" | "default" {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "error";
  if (status === "PENDING") return "warning";
  return "default";
}

export function GfenceRequestsApprovalCard({ onFeedback }: GfenceRequestsApprovalCardProps) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("PENDING");

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["gfence-admin-requests", statusFilter],
    queryFn: () =>
      getGfenceAdminRequests({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        limit: 100,
      }),
    retry: false,
  });

  const reviewMut = useMutation({
    mutationFn: (payload: {
      kind: "leave" | "wfh";
      id: string;
      status: "APPROVED" | "REJECTED";
    }) => reviewGfenceRequest(payload),
    onSuccess: (_res, vars) => {
      onFeedback?.({
        kind: "ok",
        text: `${vars.kind === "leave" ? "Leave" : "WFH"} request ${vars.status.toLowerCase()}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["gfence-admin-requests"] });
    },
    onError: (err) => {
      onFeedback?.({ kind: "err", text: (err as Error).message });
    },
  });

  const leaveList = data?.leaveRequests ?? [];
  const wfhList = data?.wfhRequests ?? [];
  const totalCount = leaveList.length + wfhList.length;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base">Leave & WFH Approvals</CardTitle>
          {totalCount > 0 && (
            <Badge variant={statusFilter === "PENDING" ? "warning" : "default"} className="text-[10px]">
              {totalCount}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-[8px] border border-border-input bg-surface px-2.5 text-xs text-text-primary"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All Requests</option>
          </select>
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
          <p className="text-xs text-text-secondary">Loading Leave & WFH requests…</p>
        ) : totalCount === 0 ? (
          <p className="text-xs text-text-tertiary">
            No {statusFilter === "ALL" ? "" : `${statusFilter.toLowerCase()} `}leave or WFH requests.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {leaveList.map((lr) => (
              <div
                key={`leave-${lr.id}`}
                className="rounded-[8px] border border-border-light p-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-text-primary">
                    {lr.user?.fullName || lr.user?.email || "Staff"}{" "}
                    <span className="font-normal text-text-tertiary">
                      · {lr.branchName || "Unassigned"}
                    </span>
                  </p>
                  <p className="text-text-secondary mt-0.5">
                    Leave ({lr.leaveType} · {lr.totalDays}d{lr.isHalfDay ? " half" : ""}) ·{" "}
                    {lr.leaveDate}
                    {lr.toDate && lr.toDate !== lr.leaveDate ? ` → ${lr.toDate}` : ""}
                  </p>
                  {lr.reason && <p className="text-[11px] text-text-tertiary mt-0.5">{lr.reason}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={badgeTone(lr.status)} className="text-[10px]">
                    {lr.status}
                  </Badge>
                  {lr.status === "PENDING" && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          reviewMut.mutate({ kind: "leave", id: lr.id, status: "APPROVED" })
                        }
                        disabled={reviewMut.isPending}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Approve
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          reviewMut.mutate({ kind: "leave", id: lr.id, status: "REJECTED" })
                        }
                        disabled={reviewMut.isPending}
                      >
                        <X className="h-3.5 w-3.5 mr-1" /> Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {wfhList.map((w) => (
              <div
                key={`wfh-${w.id}`}
                className="rounded-[8px] border border-border-light p-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-text-primary">
                    {w.user?.fullName || w.user?.email || "Staff"}{" "}
                    <span className="font-normal text-text-tertiary">
                      · {w.branchName || "Unassigned"}
                    </span>
                  </p>
                  <p className="text-text-secondary mt-0.5">
                    {w.type === "FIELD_WORK" ? "Field Work" : "Work from Home"} · {w.wfhDate}
                  </p>
                  {w.reason && <p className="text-[11px] text-text-tertiary mt-0.5">{w.reason}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={badgeTone(w.status)} className="text-[10px]">
                    {w.status}
                  </Badge>
                  {w.status === "PENDING" && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          reviewMut.mutate({ kind: "wfh", id: w.id, status: "APPROVED" })
                        }
                        disabled={reviewMut.isPending}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Approve
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          reviewMut.mutate({ kind: "wfh", id: w.id, status: "REJECTED" })
                        }
                        disabled={reviewMut.isPending}
                      >
                        <X className="h-3.5 w-3.5 mr-1" /> Reject
                      </Button>
                    </>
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
