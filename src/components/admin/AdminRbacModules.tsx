"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  Copy,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import type {
  AdminOverviewData,
  DataScope,
  PermissionEntry,
  RoleEntry,
  StaffMemberEntry,
} from "./admin-types";

const SCOPES: DataScope[] = ["ALL", "TEAM", "ASSIGNED", "NONE"];

export function RolesPermissionsModule({
  data,
  onRefresh,
  onToast,
}: {
  data: AdminOverviewData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [localRoles, setLocalRoles] = useState<RoleEntry[] | null>(null);
  const roles = localRoles ?? data.roles ?? [];
  const permissions = useMemo(() => data.allPermissions ?? [], [data.allPermissions]);
  const [editing, setEditing] = useState<RoleEntry | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<{
    name: string;
    code: string;
    description: string;
    active: boolean;
    enquiryScope: DataScope;
    customerScope: DataScope;
    supportScope: DataScope;
    permissions: string[];
  }>({
    name: "",
    code: "",
    description: "",
    active: true,
    enquiryScope: "NONE",
    customerScope: "NONE",
    supportScope: "NONE",
    permissions: ["dashboard.view"],
  });

  const groupedPermissions = useMemo(() => {
    const map = new Map<string, PermissionEntry[]>();
    for (const p of permissions) {
      const list = map.get(p.module) ?? [];
      list.push(p);
      map.set(p.module, list);
    }
    return Array.from(map.entries());
  }, [permissions]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      code: "",
      description: "",
      active: true,
      enquiryScope: "NONE",
      customerScope: "NONE",
      supportScope: "NONE",
      permissions: ["dashboard.view"],
    });
    setCreating(true);
  };

  const openDuplicate = (r: RoleEntry) => {
    setEditing(null);
    setForm({
      name: `${r.name} Copy`,
      code: `${r.code}_COPY`,
      description: r.description,
      active: true,
      enquiryScope: r.enquiryScope,
      customerScope: r.customerScope,
      supportScope: r.supportScope,
      permissions: r.permissions.filter(
        (code) => !permissions.find((p) => p.code === code)?.isSuperOnly
      ),
    });
    setCreating(true);
  };

  const openEdit = (r: RoleEntry) => {
    setCreating(false);
    setEditing(r);
    setForm({
      name: r.name,
      code: r.code,
      description: r.description,
      active: r.active,
      enquiryScope: r.enquiryScope,
      customerScope: r.customerScope,
      supportScope: r.supportScope,
      permissions: [...r.permissions],
    });
  };

  const togglePermission = (code: string, isSuperOnly: boolean) => {
    if (isSuperOnly && !editing?.isProtected) return;
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(code)
        ? prev.permissions.filter((c) => c !== code)
        : [...prev.permissions, code],
    }));
  };

  const toggleModuleAll = (perms: PermissionEntry[]) => {
    const selectable = perms.filter((p) => !p.isSuperOnly).map((p) => p.code);
    if (selectable.length === 0) return;
    const allSelected = selectable.every((c) => form.permissions.includes(c));
    setForm((prev) => ({
      ...prev,
      permissions: allSelected
        ? prev.permissions.filter((c) => !selectable.includes(c))
        : Array.from(new Set([...prev.permissions, ...selectable])),
    }));
  };

  const commitRoleSave = async () => {
    setSaving(true);
    setConfirmSaveOpen(false);
    try {
      const isEdit = Boolean(editing);
      const res = await fetch("/api/admin/roles", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                id: editing!.id,
                name: form.name,
                description: form.description,
                active: form.active,
                enquiryScope: form.enquiryScope,
                customerScope: form.customerScope,
                supportScope: form.supportScope,
                permissions: form.permissions,
              }
            : form
        ),
      });
      const json = await res.json();
      if (!res.ok || !json?.status) {
        onToast(json?.statusMessage || "Failed to save role.");
        return;
      }
      setLocalRoles(json.response.roles);
      setCreating(false);
      setEditing(null);
      onToast(isEdit ? "Role permissions updated." : "Custom role created.");
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const deleteRole = async (r: RoleEntry) => {
    const res = await fetch(`/api/admin/roles?id=${encodeURIComponent(r.id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok || !json?.status) {
      onToast(json?.statusMessage || "Cannot delete role.");
      return;
    }
    setLocalRoles(json.response.roles);
    onToast(`Deleted role ${r.name}.`);
    await onRefresh();
  };

  const showEditor = creating || editing !== null;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-medium">System &amp; custom roles</h2>
          <p className="text-xs text-[#525B6C] dark:text-[#A3A9B8]">
            Configure module permissions and record-level data scopes. Protected Super Admin capabilities cannot be granted to custom roles.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create custom role</span>
        </button>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {roles.map((r) => (
          <div
            key={r.id}
            className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-[#111827] dark:text-white">
                      {r.name}
                    </h3>
                    {r.isProtected && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-mono">
                        <Lock className="w-3 h-3" />
                        Protected
                      </span>
                    )}
                    {!r.isProtected && r.isSystem && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[11px] font-mono">
                        System
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-[#525B6C] mt-0.5">{r.code}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                    r.active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {r.active ? "Active" : "Disabled"}
                </span>
              </div>
              <p className="text-xs text-[#525B6C] dark:text-[#A3A9B8] mt-2 leading-relaxed">
                {r.description || "Custom role"}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] bg-[#F5F7FA] dark:bg-white/[0.04] rounded-lg p-2.5">
                <div>
                  <span className="text-[#525B6C] block">Enquiries</span>
                  <span className="font-mono font-medium">{r.enquiryScope}</span>
                </div>
                <div>
                  <span className="text-[#525B6C] block">Customers</span>
                  <span className="font-mono font-medium">{r.customerScope}</span>
                </div>
                <div>
                  <span className="text-[#525B6C] block">Support</span>
                  <span className="font-mono font-medium">{r.supportScope}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
              <span className="text-[#525B6C] tabular-nums">
                {r.permissions.length} perms · {r.assignedStaffCount} staff
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openDuplicate(r)}
                  title="Duplicate role"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {!r.isProtected && (
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
                {!r.isSystem && !r.isProtected && (
                  <button
                    type="button"
                    onClick={() => deleteRole(r)}
                    title="Delete custom role"
                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showEditor && (
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium">
                {editing ? `Edit role: ${editing.name}` : "Create custom role"}
              </h3>
              <p className="text-xs text-[#525B6C]">
                Effective preview: {form.permissions.length} permissions · Enquiries {form.enquiryScope} · Customers {form.customerScope} · Support {form.supportScope}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium mb-1">Role name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Regional Sales Lead"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Role code</label>
              <input
                type="text"
                value={form.code}
                disabled={Boolean(editing)}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="REGIONAL_SALES_LEAD"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent text-sm font-mono disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Status</label>
              <select
                value={form.active ? "active" : "disabled"}
                onChange={(e) => setForm({ ...form, active: e.target.value === "active" })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent text-sm"
              >
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe responsibilities and boundaries"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-xs bg-[#F5F7FA] dark:bg-white/[0.04] p-4 rounded-xl">
            <div>
              <label className="block font-medium mb-1">Enquiry data scope</label>
              <select
                value={form.enquiryScope}
                onChange={(e) => setForm({ ...form, enquiryScope: e.target.value as DataScope })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C] text-sm font-mono"
              >
                {SCOPES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Customer data scope</label>
              <select
                value={form.customerScope}
                onChange={(e) => setForm({ ...form, customerScope: e.target.value as DataScope })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C] text-sm font-mono"
              >
                {SCOPES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Support ticket scope</label>
              <select
                value={form.supportScope}
                onChange={(e) => setForm({ ...form, supportScope: e.target.value as DataScope })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C] text-sm font-mono"
              >
                {SCOPES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium">Module-wise permission matrix</h4>
            <div className="grid md:grid-cols-2 gap-3">
              {groupedPermissions.map(([modName, perms]) => (
                <div
                  key={modName}
                  className="border border-slate-200 dark:border-white/10 rounded-xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-2">
                    <span className="text-xs font-medium capitalize">{modName}</span>
                    <button
                      type="button"
                      onClick={() => toggleModuleAll(perms)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#0968D5] hover:underline cursor-pointer"
                    >
                      <CheckSquare className="w-3 h-3" />
                      <span>Select all</span>
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {perms.map((p) => {
                      const checked = form.permissions.includes(p.code);
                      const locked = p.isSuperOnly && !editing?.isProtected;
                      return (
                        <label
                          key={p.code}
                          className={`flex items-center justify-between gap-2 text-xs ${
                            locked ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={locked}
                              onChange={() => togglePermission(p.code, p.isSuperOnly)}
                              className="accent-[#0968D5]"
                            />
                            <span>{p.label}</span>
                          </span>
                          <span className="text-[11px] font-mono text-[#525B6C]">
                            {p.isSuperOnly ? "SUPER_ADMIN only" : p.code}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
              className="h-9 px-4 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmSaveOpen(true)}
              className="h-9 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer"
            >
              {saving ? "Saving..." : editing ? "Save role changes" : "Create role"}
            </button>
          </div>
        </div>
      )}

      {confirmSaveOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 max-w-md w-full space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Confirm permission update</span>
            </div>
            <p className="text-xs text-[#525B6C] dark:text-[#A3A9B8] leading-relaxed">
              Role <strong>{form.name || form.code}</strong> will have{" "}
              <strong>{form.permissions.length}</strong> permissions (Enquiries:{" "}
              <code>{form.enquiryScope}</code>, Customers: <code>{form.customerScope}</code>, Support:{" "}
              <code>{form.supportScope}</code>). Effective access updates immediately for assigned staff.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSaveOpen(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitRoleSave}
                className="h-9 px-4 rounded-lg bg-[#0968D5] text-white text-xs font-medium cursor-pointer"
              >
                Confirm &amp; save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StaffManagementModule({
  data,
  onRefresh,
  onToast,
}: {
  data: AdminOverviewData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const canManage =
    Boolean(data.admin.isSuperAdmin) ||
    Boolean(data.admin.permissions?.includes("staff.manage"));
  const [localStaff, setLocalStaff] = useState<StaffMemberEntry[] | null>(null);
  const staffList = useMemo(
    () => localStaff ?? (data.staffUsers as StaffMemberEntry[]) ?? [],
    [localStaff, data.staffUsers]
  );
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<StaffMemberEntry | null>(null);
  const [creating, setCreating] = useState(false);

  const [newForm, setNewForm] = useState({
    employeeId: "",
    name: "",
    email: "",
    password: "",
    department: "Sales",
    reportingManagerId: "",
    roleCode: "SALES_EXECUTIVE",
  });

  const [editForm, setEditForm] = useState({
    name: "",
    employeeId: "",
    department: "",
    reportingManagerId: "",
    roleCode: "",
    active: true,
    password: "",
  });

  const roles = data.roles ?? [];

  const filtered = useMemo(() => {
    return staffList.filter((s) => {
      if (roleFilter !== "ALL" && s.primaryRoleCode !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && !s.active) return false;
      if (statusFilter === "SUSPENDED" && s.active) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          (s.employeeId || "").toLowerCase().includes(q) ||
          (s.department || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [staffList, roleFilter, statusFilter, search]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/staff")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok: isOk, json }) => {
        if (!active || !isOk || !json?.status) return;
        setLocalStaff(json.response.staffUsers);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const openEditor = (s: StaffMemberEntry) => {
    setSelected(s);
    setEditForm({
      name: s.name,
      employeeId: s.employeeId || "",
      department: s.department || "",
      reportingManagerId: s.reportingManagerId || "",
      roleCode: s.primaryRoleCode || "SALES_EXECUTIVE",
      active: s.active,
      password: "",
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newForm),
    });
    const json = await res.json();
    if (!res.ok || !json?.status) {
      onToast(json?.statusMessage || "Failed to create staff account.");
      return;
    }
    setLocalStaff(json.response.staffUsers);
    setCreating(false);
    setNewForm({
      employeeId: "",
      name: "",
      email: "",
      password: "",
      department: "Sales",
      reportingManagerId: "",
      roleCode: "SALES_EXECUTIVE",
    });
    onToast("Staff account created. Mandatory MFA will be required on first login.");
    await onRefresh();
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selected.id,
        name: editForm.name,
        employeeId: editForm.employeeId,
        department: editForm.department,
        reportingManagerId: editForm.reportingManagerId,
        roleCode: editForm.roleCode,
        active: editForm.active,
        ...(editForm.password ? { password: editForm.password } : {}),
      }),
    });
    const json = await res.json();
    if (!res.ok || !json?.status) {
      onToast(json?.statusMessage || "Failed to update staff account.");
      return;
    }
    setLocalStaff(json.response.staffUsers);
    setSelected(null);
    onToast("Staff account updated and active sessions revalidated.");
    await onRefresh();
  };

  const revokeSession = async (staffId: string, sessionId?: string) => {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        sessionId
          ? { id: staffId, revokeSessionId: sessionId }
          : { id: staffId, revokeAllSessions: true }
      ),
    });
    const json = await res.json();
    if (!res.ok || !json?.status) {
      onToast(json?.statusMessage || "Failed to revoke session.");
      return;
    }
    setLocalStaff(json.response.staffUsers);
    const updatedSel = json.response.staffUsers.find((u: StaffMemberEntry) => u.id === staffId);
    if (updatedSel) setSelected(updatedSel);
    onToast(sessionId ? "Session revoked." : "All sessions revoked.");
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center border border-slate-200 dark:border-white/10 rounded-lg px-3 h-9 w-64">
            <Search className="w-3.5 h-3.5 text-[#525B6C] mr-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, emp ID"
              className="w-full text-xs bg-transparent outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C] text-xs"
          >
            <option value="ALL">All roles</option>
            {roles.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C] text-xs"
          >
            <option value="ALL">All status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add staff member</span>
          </button>
        )}
      </div>

      {creating && canManage && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 grid sm:grid-cols-3 gap-3 text-xs"
        >
          <input
            type="text"
            value={newForm.employeeId}
            onChange={(e) => setNewForm({ ...newForm, employeeId: e.target.value })}
            placeholder="Employee ID (e.g. CHC-104)"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
          />
          <input
            type="text"
            required
            value={newForm.name}
            onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
            placeholder="Full name"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
          />
          <input
            type="email"
            required
            value={newForm.email}
            onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
            placeholder="Work email"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
          />
          <input
            type="password"
            required
            minLength={10}
            value={newForm.password}
            onChange={(e) => setNewForm({ ...newForm, password: e.target.value })}
            placeholder="Temporary password (min 10 chars)"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
          />
          <input
            type="text"
            value={newForm.department}
            onChange={(e) => setNewForm({ ...newForm, department: e.target.value })}
            placeholder="Department"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
          />
          <select
            value={newForm.roleCode}
            onChange={(e) => setNewForm({ ...newForm, roleCode: e.target.value })}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C]"
          >
            {roles
              .filter((r) => r.active && r.code !== "LEGACY_RESTRICTED")
              .map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
          </select>
          <select
            value={newForm.reportingManagerId}
            onChange={(e) => setNewForm({ ...newForm, reportingManagerId: e.target.value })}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C]"
          >
            <option value="">No reporting manager</option>
            {staffList.map((m) => (
              <option key={m.id} value={m.id}>
                Reports to: {m.name}
              </option>
            ))}
          </select>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer"
            >
              Create staff account
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10 text-[#525B6C]">
              <th className="py-3 px-4 font-medium">Staff member</th>
              <th className="py-3 px-4 font-medium">Role</th>
              <th className="py-3 px-4 font-medium">Department &amp; Manager</th>
              <th className="py-3 px-4 font-medium">Assigned</th>
              <th className="py-3 px-4 font-medium">MFA</th>
              <th className="py-3 px-4 font-medium">Last login</th>
              <th className="py-3 px-4 font-medium">Status</th>
              {canManage && <th className="py-3 px-4 font-medium text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {filtered.map((s) => (
              <tr key={s.id}>
                <td className="py-3 px-4">
                  <div className="font-medium text-[#111827] dark:text-white">
                    {s.name}
                    {s.employeeId ? (
                      <span className="ml-1.5 text-[11px] font-mono text-[#525B6C]">
                        ({s.employeeId})
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[11px] text-[#525B6C]">{s.email}</div>
                </td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono text-[11px]">
                    <Shield className="w-3 h-3" />
                    {s.primaryRoleCode}
                  </span>
                  {s.legacyRoleNotice && (
                    <span className="block text-[10px] text-amber-600 mt-0.5">
                      Legacy migration — assign role
                    </span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <div>{s.department || "—"}</div>
                  <div className="text-[11px] text-[#525B6C]">
                    {s.reportingManagerName ? `Mgr: ${s.reportingManagerName}` : ""}
                  </div>
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {s.assignedEnquiryCount ?? 0} enq · {s.assignedTicketCount ?? 0} tkt
                </td>
                <td className="py-3 px-4">
                  {s.mfaEnabled ? (
                    <span className="text-emerald-700 font-medium">Active</span>
                  ) : (
                    <span className="text-amber-600 font-medium">Pending</span>
                  )}
                </td>
                <td className="py-3 px-4 text-[#525B6C]">{s.lastLoginAt}</td>
                <td className="py-3 px-4">
                  {s.active ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <UserCheck className="w-3.5 h-3.5" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                      <UserX className="w-3.5 h-3.5" />
                      Suspended
                    </span>
                  )}
                </td>
                {canManage && (
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(s)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium"
                    >
                      Manage
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && canManage && (
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium">Manage staff: {selected.name}</h3>
              <p className="text-xs text-[#525B6C]">{selected.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleUpdate} className="grid sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium mb-1">Full name</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Employee ID</label>
              <input
                type="text"
                value={editForm.employeeId}
                onChange={(e) => setEditForm({ ...editForm, employeeId: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Department</label>
              <input
                type="text"
                value={editForm.department}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Assigned role</label>
              <select
                value={editForm.roleCode}
                onChange={(e) => setEditForm({ ...editForm, roleCode: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C]"
              >
                {roles
                  .filter((r) => r.active)
                  .map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Reporting manager</label>
              <select
                value={editForm.reportingManagerId}
                onChange={(e) =>
                  setEditForm({ ...editForm, reportingManagerId: e.target.value })
                }
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C]"
              >
                <option value="">None</option>
                {staffList
                  .filter((m) => m.id !== selected.id)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Account status</label>
              <select
                value={editForm.active ? "active" : "suspended"}
                onChange={(e) =>
                  setEditForm({ ...editForm, active: e.target.value === "active" })
                }
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C]"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended (revokes sessions)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">
                Reset password <span className="text-[#525B6C] font-normal">(optional, min 10 chars)</span>
              </label>
              <div className="flex items-center border border-slate-200 dark:border-white/10 rounded-lg px-3 h-9">
                <KeyRound className="w-3.5 h-3.5 text-[#525B6C] mr-2" />
                <input
                  type="password"
                  minLength={10}
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Leave blank to keep existing password"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer"
              >
                Save &amp; apply
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-medium">
                Active sessions ({selected.activeSessions?.length ?? 0})
              </h4>
              {(selected.activeSessions?.length ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => revokeSession(selected.id)}
                  className="text-xs text-red-600 hover:underline cursor-pointer"
                >
                  Revoke all sessions
                </button>
              )}
            </div>
            {(selected.activeSessions?.length ?? 0) === 0 ? (
              <p className="text-xs text-[#525B6C]">No active sessions.</p>
            ) : (
              <div className="space-y-2">
                {selected.activeSessions!.map((sess) => (
                  <div
                    key={sess.id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-white/[0.04]"
                  >
                    <div>
                      <span className="font-mono">{sess.ipAddress}</span> ·{" "}
                      <span className="text-[#525B6C]">Started {sess.createdAt}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => revokeSession(selected.id, sess.id)}
                      className="text-red-600 hover:underline cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
