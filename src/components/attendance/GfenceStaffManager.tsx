"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Users, Search, RefreshCw, CheckCircle2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { Employee } from "@/lib/api/employees";
import {
  getGfenceStaff,
  saveGfenceStaffMember,
  updateGfenceStaffAssignment,
  type GfenceBranchRecord,
  type GfenceStaffRecord,
} from "@/lib/api/gfence";

interface GfenceStaffManagerProps {
  branches: GfenceBranchRecord[];
  selectedErpBranch: string;
  erpEmployees: Employee[];
  onFeedback: (msg: { kind: "ok" | "err"; text: string }) => void;
}

export function GfenceStaffManager({
  branches,
  selectedErpBranch,
  erpEmployees,
  onFeedback,
}: GfenceStaffManagerProps) {
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [assignBranchId, setAssignBranchId] = useState<string>("");
  const [role, setRole] = useState<"STAFF" | "MANAGER" | "ADMIN">("STAFF");
  const [pin, setPin] = useState("");
  const [password, setPassword] = useState("");
  const [showErpPicker, setShowErpPicker] = useState(false);

  const [filterBranchId, setFilterBranchId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Default assignment branch to the matching configured G-Fence branch
  useEffect(() => {
    if (branches.length === 0) return;
    const match = branches.find(
      (b) => b.name.toLowerCase() === selectedErpBranch.toLowerCase(),
    );
    if (match) {
      setAssignBranchId(match.id);
    } else if (!assignBranchId) {
      setAssignBranchId(branches[0].id);
    }
  }, [branches, selectedErpBranch, assignBranchId]);

  const {
    data: staffRes,
    isLoading: staffLoading,
    error: staffError,
    refetch: refetchStaff,
  } = useQuery({
    queryKey: ["gfence-staff-directory"],
    queryFn: () => getGfenceStaff(),
    retry: false,
  });

  const addStaffMut = useMutation({
    mutationFn: () => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      if (!cleanName || !cleanEmail) {
        throw new Error("Full Name and Email are required.");
      }
      if (pin.trim() && !/^\d{6}$/.test(pin.trim())) {
        throw new Error("PIN must be exactly 6 digits (or leave blank).");
      }
      if (password.trim() && password.trim().length < 6) {
        throw new Error("Password must be at least 6 characters (or leave blank).");
      }
      return saveGfenceStaffMember({
        email: cleanEmail,
        fullName: cleanName,
        branchId: assignBranchId || null,
        role,
        isActive: true,
        pin: pin.trim() || undefined,
        password: password.trim() || undefined,
      });
    },
    onSuccess: (res) => {
      const branchLabel = res.staff.branch?.name || "Unassigned";
      onFeedback({
        kind: "ok",
        text: `${res.created ? "Added" : "Updated"} ${res.staff.fullName} → ${branchLabel}.`,
      });
      setFullName("");
      setEmail("");
      setPin("");
      setPassword("");
      queryClient.invalidateQueries({ queryKey: ["gfence-staff-directory"] });
    },
    onError: (err) => onFeedback({ kind: "err", text: (err as Error).message }),
  });

  const updateAssignmentMut = useMutation({
    mutationFn: (payload: {
      userId: string;
      branchId?: string | null;
      role?: "STAFF" | "MANAGER" | "ADMIN";
      isActive?: boolean;
    }) => updateGfenceStaffAssignment(payload),
    onSuccess: (res) => {
      onFeedback({
        kind: "ok",
        text: `Updated ${res.staff.fullName} (${res.staff.branch?.name || "Unassigned"}).`,
      });
      queryClient.invalidateQueries({ queryKey: ["gfence-staff-directory"] });
    },
    onError: (err) => onFeedback({ kind: "err", text: (err as Error).message }),
  });

  const registeredStaff = staffRes?.staff ?? [];

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registeredStaff.filter((s: GfenceStaffRecord) => {
      if (filterBranchId === "__UNASSIGNED__" && s.branchId) return false;
      if (filterBranchId && filterBranchId !== "__UNASSIGNED__" && s.branchId !== filterBranchId) {
        return false;
      }
      if (q && !s.fullName.toLowerCase().includes(q) && !s.email.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [registeredStaff, filterBranchId, searchQuery]);

  const registeredEmailSet = useMemo(
    () => new Set(registeredStaff.map((s) => s.email.toLowerCase())),
    [registeredStaff],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Add Staff & Assign to Branch */}
        <Card className="xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-primary" />
              Add Staff &amp; Assign to Branch
            </CardTitle>
            {erpEmployees.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowErpPicker((v) => !v)}
              >
                {showErpPicker ? "Hide ERP List" : `Pick ERP Staff (${erpEmployees.length})`}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {showErpPicker && (
              <div className="rounded-[10px] border border-border-light bg-app-bg p-2.5 max-h-48 overflow-y-auto space-y-1.5">
                <p className="text-[11px] font-medium text-text-secondary">
                  ERP Employees ({selectedErpBranch}) — click to prefill form:
                </p>
                {erpEmployees.map((emp) => {
                  const empEmail = (emp.user_id || emp.personal_email || "").trim().toLowerCase();
                  const alreadyInGfence = empEmail ? registeredEmailSet.has(empEmail) : false;
                  return (
                    <div
                      key={emp.name}
                      className="flex items-center justify-between gap-2 rounded-[6px] bg-surface px-2.5 py-1.5 border border-border-light/60 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-text-primary truncate">{emp.employee_name}</p>
                        <p className="text-[11px] text-text-tertiary truncate">
                          {empEmail || "No email in Frappe — enter manually below"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {alreadyInGfence && (
                          <Badge variant="success" className="text-[10px]">Added</Badge>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFullName(emp.employee_name);
                            setEmail(empEmail);
                          }}
                        >
                          Use
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-text-secondary">Full Name</label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Staff Full Name"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Work Email</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@smartuplearning.com"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">Assign Branch</label>
                <select
                  value={assignBranchId}
                  onChange={(e) => setAssignBranchId(e.target.value)}
                  className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-sm text-text-primary"
                >
                  <option value="">Unassigned</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.code ? `(${b.code})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">G-Fence Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "STAFF" | "MANAGER" | "ADMIN")}
                  className="mt-1 w-full h-10 rounded-[10px] border border-border-input bg-surface px-3 text-sm text-text-primary"
                >
                  <option value="STAFF">STAFF (Punch In/Out User)</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">6-Digit PIN (Optional)</label>
                <Input
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="e.g. 123456"
                  maxLength={6}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary">App Password (Optional)</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars (optional)"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-text-tertiary">
                Added directly to G-Fence staging (no live Frappe writes).
              </p>
              <Button
                type="button"
                onClick={() => addStaffMut.mutate()}
                disabled={addStaffMut.isPending || !fullName.trim() || !email.trim()}
              >
                <UserPlus className="h-4 w-4 mr-1.5" />
                {addStaffMut.isPending ? "Saving..." : "Add / Assign Staff"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Staff Directory & Branch Assignment Table */}
        <Card className="xl:col-span-7">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              G-Fence Staff &amp; Branch Assignments ({filteredStaff.length})
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-text-tertiary absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search staff…"
                  className="h-8 pl-8 pr-2.5 rounded-[8px] border border-border-input bg-surface text-xs text-text-primary w-40"
                />
              </div>
              <select
                value={filterBranchId}
                onChange={(e) => setFilterBranchId(e.target.value)}
                className="h-8 rounded-[8px] border border-border-input bg-surface px-2.5 text-xs text-text-primary"
              >
                <option value="">All Branches</option>
                <option value="__UNASSIGNED__">Unassigned</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <Button type="button" variant="ghost" size="sm" onClick={() => refetchStaff()}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {staffLoading ? (
              <p className="text-xs text-text-secondary">Loading G-Fence staff directory…</p>
            ) : staffError ? (
              <p className="text-xs text-warning">{(staffError as Error).message}</p>
            ) : filteredStaff.length === 0 ? (
              <p className="text-xs text-text-tertiary">
                No staff registered yet. Add a staff member on the left or use Sync Branch Staff above.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border-light text-left text-text-secondary">
                      <th className="py-2 pr-3">Staff</th>
                      <th className="py-2 pr-3">Assigned Branch</th>
                      <th className="py-2 pr-3">Role</th>
                      <th className="py-2 pr-3">Verification</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.map((s) => (
                      <tr key={s.id} className="border-b border-border-light/60">
                        <td className="py-2 pr-3">
                          <p className="font-medium text-text-primary">{s.fullName}</p>
                          <p className="text-[11px] text-text-tertiary">{s.email}</p>
                        </td>
                        <td className="py-2 pr-3">
                          <select
                            aria-label={`Branch for ${s.fullName}`}
                            value={s.branchId ?? ""}
                            disabled={updateAssignmentMut.isPending}
                            onChange={(e) =>
                              updateAssignmentMut.mutate({
                                userId: s.id,
                                branchId: e.target.value || null,
                              })
                            }
                            className="h-8 rounded-[6px] border border-border-input bg-surface px-2 text-xs text-text-primary max-w-[190px]"
                          >
                            <option value="">Unassigned</option>
                            {branches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-3">
                          <select
                            aria-label={`Role for ${s.fullName}`}
                            value={s.role}
                            disabled={updateAssignmentMut.isPending}
                            onChange={(e) =>
                              updateAssignmentMut.mutate({
                                userId: s.id,
                                role: e.target.value as "STAFF" | "MANAGER" | "ADMIN",
                              })
                            }
                            className="h-8 rounded-[6px] border border-border-input bg-surface px-2 text-xs text-text-primary"
                          >
                            <option value="STAFF">STAFF</option>
                            <option value="MANAGER">MANAGER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td className="py-2 pr-3">
                          {s.verification.enrolled ? (
                            <Badge variant="success" className="text-[10px]">
                              <ShieldCheck className="h-3 w-3 mr-1" />
                              {s.verification.enrolledMethod || "Enrolled"}
                            </Badge>
                          ) : (
                            <Badge variant="default" className="text-[10px]">
                              Geofence Tap
                            </Badge>
                          )}
                        </td>
                        <td className="py-2">
                          <button
                            type="button"
                            disabled={updateAssignmentMut.isPending}
                            onClick={() =>
                              updateAssignmentMut.mutate({
                                userId: s.id,
                                isActive: !s.isActive,
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium border transition-colors ${
                              s.isActive
                                ? "bg-success/10 text-success border-success/20 hover:bg-success/20"
                                : "bg-error/10 text-error border-error/20 hover:bg-error/20"
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {s.isActive ? "Active" : "Disabled"}
                          </button>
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
    </div>
  );
}
