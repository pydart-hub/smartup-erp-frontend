"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UserPlus,
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { Employee } from "@/lib/api/employees";
import {
  getGfenceStaff,
  saveGfenceStaffMember,
  syncGfenceStaff,
  updateGfenceStaffAssignment,
  type GfenceBranchRecord,
  type GfenceStaffRecord,
} from "@/lib/api/gfence";

interface GfenceStaffManagerProps {
  branches: GfenceBranchRecord[];
  erpBranchNames?: string[];
  selectedErpBranch: string;
  erpEmployees: Employee[];
  allErpEmployees?: Employee[];
  onFeedback: (msg: { kind: "ok" | "err"; text: string }) => void;
}

interface BranchTabItem {
  key: string;
  label: string;
  gfenceBranch: GfenceBranchRecord | null;
  syncedStaff: GfenceStaffRecord[];
  unregisteredErpStaff: Employee[];
  totalErpCount: number;
}

const UNASSIGNED_KEY = "__UNASSIGNED__";
const ALL_KEY = "__ALL__";

export function GfenceStaffManager({
  branches,
  erpBranchNames = [],
  selectedErpBranch,
  erpEmployees,
  allErpEmployees,
  onFeedback,
}: GfenceStaffManagerProps) {
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [assignBranchId, setAssignBranchId] = useState<string>("");
  const [role, setRole] = useState<"STAFF" | "MANAGER" | "ADMIN">("STAFF");
  const [pin, setPin] = useState("");
  const [password, setPassword] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showErpPicker, setShowErpPicker] = useState(false);

  const [activeTabKey, setActiveTabKey] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: staffRes,
    isLoading: staffLoading,
    error: staffError,
    refetch: refetchStaff,
  } = useQuery({
    queryKey: ["gfence-staff-directory"],
    queryFn: () => getGfenceStaff({ limit: 500 }),
    retry: false,
  });

  const registeredStaff = staffRes?.staff ?? [];
  const fullErpPool = allErpEmployees ?? erpEmployees;

  const registeredEmailSet = useMemo(
    () => new Set(registeredStaff.map((s) => s.email.toLowerCase())),
    [registeredStaff],
  );

  // Build branch-wise directory uniting configured G-Fence branches & ERP branches
  const branchTabs = useMemo<BranchTabItem[]>(() => {
    const map = new Map<string, BranchTabItem>();
    const addKey = (name: string) => name.trim().toLowerCase();

    for (const b of branches) {
      const k = addKey(b.name);
      if (!k) continue;
      map.set(k, {
        key: k,
        label: b.name,
        gfenceBranch: b,
        syncedStaff: [],
        unregisteredErpStaff: [],
        totalErpCount: 0,
      });
    }

    for (const name of erpBranchNames) {
      const k = addKey(name);
      if (!k || map.has(k)) continue;
      map.set(k, {
        key: k,
        label: name,
        gfenceBranch: null,
        syncedStaff: [],
        unregisteredErpStaff: [],
        totalErpCount: 0,
      });
    }

    // Group synced G-Fence staff by assigned branch
    for (const s of registeredStaff) {
      if (!s.branchId || !s.branch?.name) continue;
      const k = addKey(s.branch.name);
      const item = map.get(k);
      if (item) {
        item.syncedStaff.push(s);
      } else {
        map.set(k, {
          key: k,
          label: s.branch.name,
          gfenceBranch: branches.find((b) => b.id === s.branchId) ?? null,
          syncedStaff: [s],
          unregisteredErpStaff: [],
          totalErpCount: 0,
        });
      }
    }

    // Attach active ERP staff (registered & unregistered) by company/branch
    for (const emp of fullErpPool) {
      const company = (emp.company || "").trim();
      if (!company || company === "Smart Up") continue;
      const k = addKey(company);
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          label: company,
          gfenceBranch: null,
          syncedStaff: [],
          unregisteredErpStaff: [],
          totalErpCount: 0,
        });
      }
      const item = map.get(k)!;
      item.totalErpCount += 1;
      const empEmail = (emp.user_id || emp.personal_email || "").trim().toLowerCase();
      if (!empEmail || !registeredEmailSet.has(empEmail)) {
        item.unregisteredErpStaff.push(emp);
      }
    }

    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [branches, erpBranchNames, registeredStaff, fullErpPool, registeredEmailSet]);

  const unassignedStaff = useMemo(
    () => registeredStaff.filter((s) => !s.branchId),
    [registeredStaff],
  );

  // Sync active branch tab only when `selectedErpBranch` changes (not on background refetches)
  const lastSyncedErpBranchRef = useRef("");
  useEffect(() => {
    if (!selectedErpBranch || branchTabs.length === 0) return;
    if (lastSyncedErpBranchRef.current === selectedErpBranch) return;
    const matchTab = branchTabs.find(
      (t) => t.key === selectedErpBranch.trim().toLowerCase(),
    );
    if (matchTab) {
      setActiveTabKey(matchTab.key);
      lastSyncedErpBranchRef.current = selectedErpBranch;
    }
    const matchGfence = branches.find(
      (b) => b.name.toLowerCase() === selectedErpBranch.toLowerCase(),
    );
    if (matchGfence) {
      setAssignBranchId(matchGfence.id);
    }
  }, [selectedErpBranch, branchTabs, branches]);

  useEffect(() => {
    if (!activeTabKey && branchTabs.length > 0) {
      setActiveTabKey(branchTabs[0]!.key);
    }
    if (!assignBranchId && branches.length > 0) {
      setAssignBranchId(branches[0]!.id);
    }
  }, [activeTabKey, branchTabs, assignBranchId, branches]);

  const currentTab = useMemo(
    () => branchTabs.find((t) => t.key === activeTabKey) ?? null,
    [branchTabs, activeTabKey],
  );

  const addStaffMut = useMutation({
    mutationFn: (override?: {
      email: string;
      fullName: string;
      branchId: string | null;
      role?: "STAFF" | "MANAGER" | "ADMIN";
      pin?: string;
      password?: string;
    }) => {
      const targetEmail = (override?.email ?? email).trim().toLowerCase();
      const targetName = (override?.fullName ?? fullName).trim();
      const targetBranchId = override ? override.branchId : assignBranchId || null;
      const targetPin = override?.pin ?? pin.trim();
      const targetPassword = override?.password ?? password.trim();

      if (!targetName || !targetEmail) {
        throw new Error("Full Name and Email are required.");
      }
      if (targetPin && !/^\d{6}$/.test(targetPin)) {
        throw new Error("PIN must be exactly 6 digits (or leave blank).");
      }
      if (targetPassword && targetPassword.length < 6) {
        throw new Error("Password must be at least 6 characters (or leave blank).");
      }
      return saveGfenceStaffMember({
        email: targetEmail,
        fullName: targetName,
        branchId: targetBranchId,
        role: override?.role ?? role,
        isActive: true,
        pin: targetPin || undefined,
        password: targetPassword || undefined,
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

  const syncBranchUnregisteredMut = useMutation({
    mutationFn: (tab: BranchTabItem) => {
      const items = tab.unregisteredErpStaff
        .map((e) => ({
          email: (e.user_id || e.personal_email || "").trim().toLowerCase(),
          fullName: e.employee_name,
          branchCode: tab.gfenceBranch?.code || undefined,
          branchName: tab.gfenceBranch?.name || tab.label,
          role: "STAFF" as const,
          isActive: true,
        }))
        .filter((s) => s.email.includes("@"));

      if (items.length === 0) {
        throw new Error(`No ERP employees with valid emails left to sync in ${tab.label}.`);
      }
      return syncGfenceStaff(items);
    },
    onSuccess: (res, tab) => {
      onFeedback({
        kind: "ok",
        text: `Synced ${tab.label}: ${res.created} added, ${res.updated} updated in G-Fence staging.`,
      });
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

  const q = searchQuery.trim().toLowerCase();

  const displayedSyncedStaff = useMemo(() => {
    const base =
      activeTabKey === ALL_KEY
        ? registeredStaff
        : activeTabKey === UNASSIGNED_KEY
          ? unassignedStaff
          : currentTab?.syncedStaff ?? [];

    if (!q) return base;
    return base.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.branch?.name || "").toLowerCase().includes(q),
    );
  }, [activeTabKey, registeredStaff, unassignedStaff, currentTab, q]);

  const displayedUnregisteredErp = useMemo(() => {
    if (!currentTab) return [];
    const list = currentTab.unregisteredErpStaff;
    if (!q) return list;
    return list.filter((e) => {
      const em = (e.user_id || e.personal_email || "").toLowerCase();
      return (
        e.employee_name.toLowerCase().includes(q) ||
        em.includes(q) ||
        (e.designation || "").toLowerCase().includes(q)
      );
    });
  }, [currentTab, q]);

  const pickerPool = useMemo(() => {
    if (currentTab && currentTab.totalErpCount > 0) {
      return fullErpPool.filter(
        (e) => (e.company || "").trim().toLowerCase() === currentTab.key,
      );
    }
    return fullErpPool;
  }, [currentTab, fullErpPool]);

  const syncableInCurrentTab = useMemo(
    () =>
      (currentTab?.unregisteredErpStaff ?? []).filter((e) =>
        (e.user_id || e.personal_email || "").trim().includes("@"),
      ).length,
    [currentTab],
  );

  return (
    <div className="space-y-6">
      {/* Full-Width Compact Add / Assign Staff Card */}
      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2 py-3.5">
          <CardTitle className="text-base flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-primary" />
            Add Staff &amp; Assign to Branch
          </CardTitle>
          <div className="flex items-center gap-2">
            {fullErpPool.length > 0 && showAddForm && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowErpPicker((v) => !v)}
              >
                {showErpPicker
                  ? "Hide ERP Picker"
                  : `Pick ERP Staff (${pickerPool.length})`}
              </Button>
            )}
            <Button
              type="button"
              variant={showAddForm ? "outline" : "primary"}
              size="sm"
              onClick={() => setShowAddForm((v) => !v)}
            >
              {showAddForm ? "Collapse Form" : "+ Add / Prefill Staff"}
            </Button>
          </div>
        </CardHeader>

        {showAddForm && (
          <CardContent className="space-y-4 pt-0">
            {showErpPicker && (
              <div className="rounded-[10px] border border-border-light bg-app-bg p-3 max-h-52 overflow-y-auto grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {pickerPool.map((emp) => {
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
                          {empEmail || "No email in Frappe"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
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
                            const matched = branches.find(
                              (b) => b.name.toLowerCase() === (emp.company || "").toLowerCase(),
                            );
                            if (matched) setAssignBranchId(matched.id);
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

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                Added directly to G-Fence staging (zero live Frappe writes).
              </p>
              <Button
                type="button"
                onClick={() => addStaffMut.mutate(undefined)}
                disabled={addStaffMut.isPending || !fullName.trim() || !email.trim()}
              >
                <UserPlus className="h-4 w-4 mr-1.5" />
                {addStaffMut.isPending ? "Saving..." : "Add / Assign Staff"}
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Full-Width Branch-Wise Staff Directory */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Branch-Wise G-Fence Staff &amp; Assignments
              </CardTitle>
              <p className="text-xs text-text-secondary mt-0.5">
                {registeredStaff.length} synced in G-Fence · {fullErpPool.length} active in ERP across{" "}
                {branchTabs.length} branches
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-text-tertiary absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search staff or email…"
                  className="h-9 pl-8 pr-3 rounded-[8px] border border-border-input bg-surface text-xs text-text-primary w-52"
                />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => refetchStaff()}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Branch Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {branchTabs.map((tab) => {
              const active = activeTabKey === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTabKey(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                    active
                      ? "bg-primary text-white border-primary"
                      : "bg-app-bg text-text-secondary border-border-light hover:border-primary/40"
                  }`}
                >
                  <Building2 className="h-3 w-3" />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-white/20 text-white" : "bg-surface text-text-primary border border-border-light"
                    }`}
                  >
                    {tab.syncedStaff.length}
                    {tab.totalErpCount > 0 ? ` / ${tab.totalErpCount} ERP` : ""}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveTabKey(UNASSIGNED_KEY)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                activeTabKey === UNASSIGNED_KEY
                  ? "bg-primary text-white border-primary"
                  : "bg-app-bg text-text-secondary border-border-light hover:border-primary/40"
              }`}
            >
              <span>Unassigned</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  activeTabKey === UNASSIGNED_KEY
                    ? "bg-white/20 text-white"
                    : "bg-surface text-text-primary border border-border-light"
                }`}
              >
                {unassignedStaff.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTabKey(ALL_KEY)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                activeTabKey === ALL_KEY
                  ? "bg-primary text-white border-primary"
                  : "bg-app-bg text-text-secondary border-border-light hover:border-primary/40"
              }`}
            >
              <span>All Synced ({registeredStaff.length})</span>
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Active Branch Summary Strip */}
          {currentTab && (
            <div className="rounded-[10px] border border-border-light bg-app-bg p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-text-primary">
                    {currentTab.label}
                  </span>
                  <Badge
                    variant={currentTab.gfenceBranch ? "success" : "warning"}
                    className="text-[10px]"
                  >
                    {currentTab.gfenceBranch ? "Geofence Configured" : "Geofence Not Saved Yet"}
                  </Badge>
                </div>
                <p className="text-text-secondary">
                  <strong>{currentTab.syncedStaff.length}</strong> assigned in G-Fence ·{" "}
                  <strong>{currentTab.unregisteredErpStaff.length}</strong> active ERP staff not yet in G-Fence
                </p>
              </div>

              {syncableInCurrentTab > 0 && (
                <div className="flex items-center gap-2">
                  {!currentTab.gfenceBranch && (
                    <span className="text-[11px] text-warning">
                      Save branch geofence above first to auto-assign on sync
                    </span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    disabled={syncBranchUnregisteredMut.isPending || !currentTab.gfenceBranch}
                    onClick={() => syncBranchUnregisteredMut.mutate(currentTab)}
                  >
                    <Users className="h-3.5 w-3.5 mr-1.5" />
                    {syncBranchUnregisteredMut.isPending
                      ? "Syncing..."
                      : `Sync Unregistered ERP Staff (${syncableInCurrentTab})`}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Registered / Synced G-Fence Staff Table */}
          {staffLoading ? (
            <p className="text-xs text-text-secondary">Loading G-Fence staff directory…</p>
          ) : staffError ? (
            <p className="text-xs text-warning">{(staffError as Error).message}</p>
          ) : displayedSyncedStaff.length === 0 ? (
            <p className="text-xs text-text-tertiary">
              {currentTab
                ? `No G-Fence staff assigned to ${currentTab.label} yet.`
                : "No matching staff found."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border-light text-left text-text-secondary">
                    <th className="py-2.5 pr-4">Staff Member</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Assigned Branch</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Verification</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedSyncedStaff.map((s) => (
                    <tr key={s.id} className="border-b border-border-light/60 hover:bg-app-bg/50">
                      <td className="py-2.5 pr-4 font-medium text-text-primary">{s.fullName}</td>
                      <td className="py-2.5 pr-4 text-text-secondary">{s.email}</td>
                      <td className="py-2.5 pr-4">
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
                          className="h-8 rounded-[6px] border border-border-input bg-surface px-2 text-xs text-text-primary min-w-[170px]"
                        >
                          <option value="">Unassigned</option>
                          {branches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 pr-4">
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
                      <td className="py-2.5 pr-4">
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
                      <td className="py-2.5">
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

          {/* Unregistered Active ERP Staff belonging to the selected branch */}
          {currentTab && displayedUnregisteredErp.length > 0 && (
            <div className="pt-2 border-t border-border-light space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-text-secondary">
                  ERP Employees in {currentTab.label} Not Yet in G-Fence ({displayedUnregisteredErp.length})
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border-light text-left text-text-secondary">
                      <th className="py-2 pr-4">Employee</th>
                      <th className="py-2 pr-4">Designation / Dept</th>
                      <th className="py-2 pr-4">Work Email</th>
                      <th className="py-2 pr-4">Sync Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedUnregisteredErp.map((emp) => {
                      const empEmail = (emp.user_id || emp.personal_email || "").trim().toLowerCase();
                      const canQuickAdd = Boolean(empEmail && currentTab.gfenceBranch);
                      return (
                        <tr key={emp.name} className="border-b border-border-light/60">
                          <td className="py-2 pr-4 font-medium text-text-primary">
                            {emp.employee_name}
                          </td>
                          <td className="py-2 pr-4 text-text-secondary">
                            {emp.designation || emp.department || "—"}
                          </td>
                          <td className="py-2 pr-4 text-text-secondary">
                            {empEmail || (
                              <span className="text-warning">No email on Frappe record</span>
                            )}
                          </td>
                          <td className="py-2 pr-4">
                            <Badge variant="default" className="text-[10px]">
                              Not in G-Fence
                            </Badge>
                          </td>
                          <td className="py-2 text-right">
                            {canQuickAdd ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={addStaffMut.isPending}
                                onClick={() =>
                                  addStaffMut.mutate({
                                    email: empEmail,
                                    fullName: emp.employee_name,
                                    branchId: currentTab.gfenceBranch!.id,
                                    role: "STAFF",
                                  })
                                }
                              >
                                <UserPlus className="h-3.5 w-3.5 mr-1" /> Add to Branch
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setFullName(emp.employee_name);
                                  setEmail(empEmail);
                                  if (currentTab.gfenceBranch) {
                                    setAssignBranchId(currentTab.gfenceBranch.id);
                                  }
                                  setShowAddForm(true);
                                }}
                              >
                                Prefill Form
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
