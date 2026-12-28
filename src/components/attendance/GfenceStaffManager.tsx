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
  AlertTriangle,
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
  const [visitingBranchIds, setVisitingBranchIds] = useState<string[]>([]);
  const [role, setRole] = useState<"STAFF" | "MANAGER" | "ADMIN">("STAFF");
  const [pin, setPin] = useState("");
  const [password, setPassword] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showErpPicker, setShowErpPicker] = useState(false);

  const [activeTabKey, setActiveTabKey] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingVisitingUserId, setEditingVisitingUserId] = useState<string | null>(null);
  const [editingVisitingIds, setEditingVisitingIds] = useState<string[]>([]);
  const [editingCredsUserId, setEditingCredsUserId] = useState<string | null>(null);
  const [credsPassword, setCredsPassword] = useState("");
  const [credsPin, setCredsPin] = useState("");
  const [credsError, setCredsError] = useState<string | null>(null);
  const [tableFeedback, setTableFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [savedCredsIds, setSavedCredsIds] = useState<Record<string, boolean>>({});
  const addFormRef = useRef<HTMLDivElement>(null);

  const unconfiguredErpBranches = useMemo(() => {
    const configuredLower = new Set(branches.map((b) => b.name.trim().toLowerCase()));
    return erpBranchNames.filter((name) => {
      const n = name.trim();
      return n && n !== "Smart Up" && !configuredLower.has(n.toLowerCase());
    });
  }, [branches, erpBranchNames]);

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

    // Group synced G-Fence staff by Main Branch + include them under Visiting Branch tabs
    for (const s of registeredStaff) {
      const seenTabKeys = new Set<string>();
      if (s.branchId && s.branch?.name) {
        const k = addKey(s.branch.name);
        seenTabKeys.add(k);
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
      for (const vb of s.visitingBranches ?? []) {
        if (!vb.name) continue;
        const vk = addKey(vb.name);
        if (seenTabKeys.has(vk)) continue;
        seenTabKeys.add(vk);
        const vItem = map.get(vk);
        if (vItem) {
          vItem.syncedStaff.push(s);
        }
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
        visitingBranchIds: override
          ? undefined
          : visitingBranchIds.filter((id) => id !== targetBranchId),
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
      setVisitingBranchIds([]);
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
      visitingBranchIds?: string[];
      role?: "STAFF" | "MANAGER" | "ADMIN";
      isActive?: boolean;
      password?: string;
      pin?: string;
    }) => {
      const cleanPassword = payload.password?.trim();
      const cleanPin = payload.pin?.trim();
      if (cleanPassword && cleanPassword.length < 6) {
        throw new Error("App password must be at least 6 characters.");
      }
      if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
        throw new Error("PIN must be exactly 6 digits.");
      }
      return updateGfenceStaffAssignment({
        ...payload,
        password: cleanPassword || undefined,
        pin: cleanPin || undefined,
      });
    },
    onSuccess: (res, vars) => {
      const updatedPw = Boolean(vars.password?.trim());
      const updatedPin = Boolean(vars.pin?.trim());
      const okText =
        updatedPw && updatedPin
          ? `Saved login password & 6-digit PIN for ${res.staff.fullName} (${res.staff.email}).`
          : updatedPw
            ? `Saved mobile login password for ${res.staff.fullName} (${res.staff.email}).`
            : updatedPin
              ? `Saved 6-digit Punch PIN for ${res.staff.fullName}.`
              : `Updated ${res.staff.fullName} (${res.staff.branch?.name || "Unassigned"}).`;
      onFeedback({ kind: "ok", text: okText });
      setTableFeedback({ kind: "ok", text: okText });
      if (updatedPw || updatedPin) {
        setSavedCredsIds((prev) => ({ ...prev, [res.staff.id]: true }));
      }
      setEditingVisitingUserId(null);
      setEditingCredsUserId(null);
      setCredsPassword("");
      setCredsPin("");
      setCredsError(null);
      queryClient.invalidateQueries({ queryKey: ["gfence-staff-directory"] });
    },
    onError: (err, vars) => {
      const msg = (err as Error).message;
      onFeedback({ kind: "err", text: msg });
      setTableFeedback({ kind: "err", text: msg });
      if (vars.password !== undefined || vars.pin !== undefined) {
        setCredsError(msg);
      }
    },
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
      <div ref={addFormRef}>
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
                <label className="text-xs font-medium text-text-secondary">Main Branch</label>
                <select
                  value={assignBranchId}
                  onChange={(e) => {
                    const nextMain = e.target.value;
                    setAssignBranchId(nextMain);
                    setVisitingBranchIds((prev) => prev.filter((id) => id !== nextMain));
                  }}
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

            {(branches.filter((b) => b.id !== assignBranchId).length > 0 ||
              unconfiguredErpBranches.length > 0) && (
              <div>
                <label className="text-xs font-medium text-text-secondary block mb-1.5">
                  Visiting Branches (Optional — staff can also punch at checked branches)
                </label>
                <div className="flex flex-wrap gap-2">
                  {branches
                    .filter((b) => b.id !== assignBranchId)
                    .map((b) => {
                      const checked = visitingBranchIds.includes(b.id);
                      return (
                        <label
                          key={b.id}
                          className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                            checked
                              ? "border-primary bg-primary/10 text-primary font-medium"
                              : "border-border-light bg-app-bg text-text-secondary"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setVisitingBranchIds((prev) =>
                                checked ? prev.filter((id) => id !== b.id) : [...prev, b.id],
                              )
                            }
                            className="h-3.5 w-3.5 rounded accent-primary"
                          />
                          <span>{b.name}</span>
                        </label>
                      );
                    })}

                  {unconfiguredErpBranches.map((name) => (
                    <span
                      key={name}
                      title="Save this branch's geofence coordinates above first before selecting as visiting branch"
                      className="inline-flex items-center gap-1 rounded-[8px] border border-dashed border-border-light bg-app-bg/50 px-2.5 py-1.5 text-[11px] text-text-tertiary cursor-not-allowed"
                    >
                      {name} · Save geofence first
                    </span>
                  ))}
                </div>
              </div>
            )}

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
      </div>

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
          {tableFeedback && (
            <div
              className={`rounded-[10px] px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
                tableFeedback.kind === "ok"
                  ? "bg-success/10 text-success border-success/20"
                  : "bg-error/10 text-error border-error/20"
              }`}
            >
              {tableFeedback.kind === "ok" ? (
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              )}
              <span>{tableFeedback.text}</span>
            </div>
          )}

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
                    <th className="py-2.5 pr-4">Main Branch</th>
                    <th className="py-2.5 pr-4">Visiting Branches</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Verification</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedSyncedStaff.map((s) => {
                    const isVisitingInTab = Boolean(
                      currentTab &&
                        s.branch?.name?.trim().toLowerCase() !== currentTab.key &&
                        (s.visitingBranches ?? []).some(
                          (vb) => (vb.name || "").trim().toLowerCase() === currentTab.key,
                        ),
                    );
                    const isEditingVisiting = editingVisitingUserId === s.id;
                    const isEditingCreds = editingCredsUserId === s.id;
                    const visitingList = s.visitingBranches ?? [];
                    const currentVisitingIds =
                      s.visitingBranchIds ?? visitingList.map((vb) => vb.id);

                    return (
                      <React.Fragment key={s.id}>
                        <tr className="border-b border-border-light/60 hover:bg-app-bg/50">
                          <td className="py-2.5 pr-4 font-medium text-text-primary">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>{s.fullName}</span>
                              {isVisitingInTab && (
                                <Badge variant="warning" className="text-[10px]">
                                  Visiting · Main: {s.branch?.name || "Unassigned"}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 pr-4 text-text-secondary">{s.email}</td>
                          <td className="py-2.5 pr-4">
                            <select
                              aria-label={`Main branch for ${s.fullName}`}
                              value={s.branchId ?? ""}
                              disabled={updateAssignmentMut.isPending}
                              onChange={(e) => {
                                const nextMain = e.target.value || null;
                                const cleanedVisiting = nextMain
                                  ? currentVisitingIds.filter((id) => id !== nextMain)
                                  : currentVisitingIds;
                                updateAssignmentMut.mutate({
                                  userId: s.id,
                                  branchId: nextMain,
                                  visitingBranchIds: cleanedVisiting,
                                });
                              }}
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
                            <div className="flex items-center gap-1.5 flex-wrap max-w-[230px]">
                              {visitingList.map((vb) => (
                                <Badge key={vb.id} variant="default" className="text-[10px]">
                                  {vb.code || vb.name}
                                </Badge>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingVisiting) {
                                    setEditingVisitingUserId(null);
                                  } else {
                                    setEditingVisitingUserId(s.id);
                                    setEditingVisitingIds(currentVisitingIds);
                                  }
                                }}
                                className="inline-flex items-center rounded-[6px] border border-border-light bg-app-bg px-2 py-0.5 text-[11px] font-medium text-primary hover:border-primary/40"
                              >
                                {isEditingVisiting
                                  ? "Close"
                                  : visitingList.length > 0
                                    ? "Edit"
                                    : "Select Visiting Branches"}
                              </button>
                            </div>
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
                            <div className="flex items-center gap-1.5 flex-wrap">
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
                              {savedCredsIds[s.id] && (
                                <Badge variant="success" className="text-[10px]">
                                  Login Saved
                                </Badge>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingCreds) {
                                    setEditingCredsUserId(null);
                                    setCredsError(null);
                                  } else {
                                    setEditingCredsUserId(s.id);
                                    setCredsPassword("");
                                    setCredsPin("");
                                    setCredsError(null);
                                  }
                                }}
                                className="inline-flex items-center rounded-[6px] border border-border-light bg-app-bg px-2 py-0.5 text-[11px] font-medium text-primary hover:border-primary/40"
                              >
                                {isEditingCreds ? "Close" : "Set Login / PIN"}
                              </button>
                            </div>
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

                        {isEditingVisiting && (
                          <tr className="border-b border-border-light bg-app-bg/70">
                            <td colSpan={7} className="p-3">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-semibold text-text-primary">
                                    Visiting Branches for {s.fullName} (Main:{" "}
                                    {s.branch?.name || "Unassigned"})
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {branches
                                      .filter((b) => b.id !== s.branchId)
                                      .map((b) => {
                                        const checked = editingVisitingIds.includes(b.id);
                                        return (
                                          <label
                                            key={b.id}
                                            className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs cursor-pointer ${
                                              checked
                                                ? "border-primary bg-primary/10 text-primary font-medium"
                                                : "border-border-light bg-surface text-text-secondary"
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={checked}
                                              onChange={() =>
                                                setEditingVisitingIds((prev) =>
                                                  checked
                                                    ? prev.filter((id) => id !== b.id)
                                                    : [...prev, b.id],
                                                )
                                              }
                                              className="h-3.5 w-3.5 rounded accent-primary"
                                            />
                                            <span>{b.name}</span>
                                          </label>
                                        );
                                      })}

                                    {unconfiguredErpBranches.map((name) => (
                                      <span
                                        key={name}
                                        title="Save this branch's geofence coordinates above first before selecting as visiting branch"
                                        className="inline-flex items-center gap-1 rounded-[8px] border border-dashed border-border-light bg-surface/60 px-2.5 py-1 text-[11px] text-text-tertiary cursor-not-allowed"
                                      >
                                        {name} · Save geofence first
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setEditingVisitingUserId(null)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={updateAssignmentMut.isPending}
                                    onClick={() =>
                                      updateAssignmentMut.mutate({
                                        userId: s.id,
                                        visitingBranchIds: editingVisitingIds.filter(
                                          (id) => id !== s.branchId,
                                        ),
                                      })
                                    }
                                  >
                                    Save Visiting Branches
                                  </Button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}

                        {isEditingCreds && (
                          <tr className="border-b border-border-light bg-app-bg/70">
                            <td colSpan={7} className="p-3 space-y-2.5">
                              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                                <div className="grid gap-2.5 sm:grid-cols-2 flex-1 max-w-xl">
                                  <div>
                                    <label className="text-[11px] font-medium text-text-secondary block mb-1">
                                      Mobile App Password for {s.fullName} (Min 6 chars)
                                    </label>
                                    <Input
                                      type="text"
                                      value={credsPassword}
                                      onChange={(e) => {
                                        setCredsPassword(e.target.value);
                                        setCredsError(null);
                                      }}
                                      placeholder="e.g. SmartUp@2026"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[11px] font-medium text-text-secondary block mb-1">
                                      6-Digit Punch PIN (Optional)
                                    </label>
                                    <Input
                                      type="text"
                                      maxLength={6}
                                      value={credsPin}
                                      onChange={(e) => {
                                        setCredsPin(e.target.value);
                                        setCredsError(null);
                                      }}
                                      placeholder="Leave blank if not needed"
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditingCredsUserId(null);
                                      setCredsError(null);
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={
                                      updateAssignmentMut.isPending ||
                                      (!credsPassword.trim() && !credsPin.trim())
                                    }
                                    onClick={() => {
                                      setCredsError(null);
                                      updateAssignmentMut.mutate({
                                        userId: s.id,
                                        password: credsPassword.trim() || undefined,
                                        pin: credsPin.trim() || undefined,
                                      });
                                    }}
                                  >
                                    {updateAssignmentMut.isPending ? "Saving..." : "Save Login / PIN"}
                                  </Button>
                                </div>
                              </div>
                              {credsError && (
                                <p className="text-xs text-error flex items-center gap-1.5">
                                  <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                                  <span>{credsError}</span>
                                </p>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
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
                                  setVisitingBranchIds([]);
                                  setShowAddForm(true);
                                  addFormRef.current?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "start",
                                  });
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
