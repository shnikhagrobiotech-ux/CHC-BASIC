"use client";

import React, { useState } from "react";
import { Plus, ShieldCheck, Trash2, X } from "lucide-react";
import type { GeneralSettings, StaffRole, SupportTicket } from "@/lib/types";
import type { AdminOverviewData } from "./admin-types";

export function SupportModule({
  tickets,
  onRefresh,
  onToast,
}: {
  tickets: SupportTicket[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<SupportTicket | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/admin/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: editing.ticketId,
        status: editing.status,
        adminReply: editing.adminReply,
      }),
    });
    if (res.ok) {
      onToast(`Updated ticket ${editing.ticketId}`);
      setEditing(null);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
        {tickets.length === 0 ? (
          <div className="p-8 text-center text-[#525B6C]">No support requests yet.</div>
        ) : (
          tickets.map((t) => (
            <div key={t.ticketId} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[#0968D5]">{t.ticketId}</span> · <span>{t.category}</span>
                <h4 className="text-sm font-medium mt-0.5">{t.subject}</h4>
                <p className="text-[#525B6C]">{t.message}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#0968D5] font-medium">{t.status}</span>
                <button onClick={() => setEditing({ ...t })} className="px-3 py-1.5 rounded-lg bg-[#111827] text-white cursor-pointer">
                  Reply
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={save} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between"><h3 className="text-base font-medium">Update Ticket {editing.ticketId}</h3><button type="button" onClick={() => setEditing(null)}><X className="w-4 h-4" /></button></div>
            <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as SupportTicket["status"] })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]">
              <option value="Open">Open</option>
              <option value="In Review">In Review</option>
              <option value="Resolved">Resolved</option>
            </select>
            <textarea rows={3} placeholder="Advisor reply..." value={editing.adminReply ?? ""} onChange={(e) => setEditing({ ...editing, adminReply: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Reply</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function StaffModule({
  data,
  onRefresh,
  onToast,
}: {
  data: AdminOverviewData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "STAFF" as StaffRole });

  if (data.admin.staffRole !== "SUPER_ADMIN") {
    return (
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-[#525B6C]">
        Staff management is restricted to Super Admin accounts.
      </div>
    );
  }

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (res.ok) {
      onToast("Staff account created.");
      setCreating(false);
      setForm({ name: "", email: "", password: "", role: "STAFF" });
      await onRefresh();
    } else {
      onToast(d?.statusMessage || "Failed to create staff.");
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-end">
        <button onClick={() => setCreating(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Staff User
        </button>
      </div>
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-[#F5F7FA] dark:bg-[#1A1E28] text-[#525B6C] border-b border-slate-200 dark:border-white/10">
            <tr>
              <th className="px-4 py-3 font-medium">Name &amp; Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">MFA</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Last Login</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {data.staffUsers.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-[11px] text-[#525B6C]">{s.email}</div>
                </td>
                <td className="px-4 py-3 font-mono">{s.role}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 ${s.mfaEnabled ? "text-[#15803D]" : "text-amber-700"}`}>
                    <ShieldCheck className="w-3.5 h-3.5" /> {s.mfaEnabled ? "Enabled" : "Not enrolled"}
                  </span>
                </td>
                <td className="px-4 py-3">{s.active ? "Active" : "Disabled"}</td>
                <td className="px-4 py-3 text-[11px] text-[#525B6C]">{s.lastLoginAt}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/staff", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: s.id, active: !s.active }),
                      });
                      await onRefresh();
                    }}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer"
                  >
                    {s.active ? "Deactivate" : "Activate"}
                  </button>
                  {s.id !== data.admin.staffId && (
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Remove ${s.email}?`)) return;
                        await fetch(`/api/admin/staff?id=${encodeURIComponent(s.id)}`, { method: "DELETE" });
                        await onRefresh();
                      }}
                      className="text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {creating && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={createStaff} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between"><h3 className="text-base font-medium">Create Staff Account</h3><button type="button" onClick={() => setCreating(false)}><X className="w-4 h-4" /></button></div>
            <input placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <input type="email" placeholder="Staff Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <input type="password" minLength={10} placeholder="Password (min 10 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]">
              <option value="STAFF">STAFF</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Create Account</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function SettingsAuditSeoModule({
  mode,
  data,
  onRefresh,
  onToast,
}: {
  mode: "settings" | "audit" | "seo";
  data: AdminOverviewData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [settings, setSettings] = useState<GeneralSettings>(() => structuredClone(data.settings));
  const [auditFilter, setAuditFilter] = useState("");

  if (mode === "audit") {
    if (data.admin.staffRole !== "SUPER_ADMIN") {
      return (
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-[#525B6C]">
          Audit logs are restricted to Super Admin accounts.
        </div>
      );
    }
    const filtered = data.auditLogs.filter((a) => {
      const q = auditFilter.trim().toLowerCase();
      if (!q) return true;
      return a.actor.toLowerCase().includes(q) || a.action.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q);
    });
    return (
      <div className="space-y-4 text-xs">
        <input
          value={auditFilter}
          onChange={(e) => setAuditFilter(e.target.value)}
          placeholder="Filter audit logs by actor, action, or summary..."
          className="w-full max-w-sm px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#11141C]"
        />
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
          {filtered.map((a) => (
            <div key={a.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] text-[#0968D5]">{a.entityType}</span> · <strong>{a.action}</strong>
                <p className="text-[#525B6C] mt-0.5">{a.summary}</p>
              </div>
              <div className="text-right text-[11px] text-[#525B6C]">
                <div>{a.actor}</div>
                <div>{a.timestamp}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "seo") {
    return (
      <div className="space-y-4 text-xs">
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-medium">Search Engine &amp; Sitemap Inspector</h3>
            <p className="text-[#525B6C]">Verify dynamic sitemap.xml, robots.txt, and per-page meta tags.</p>
          </div>
          <div className="flex gap-2">
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">sitemap.xml</a>
            <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">robots.txt</a>
          </div>
        </div>
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#F5F7FA] dark:bg-[#1A1E28] text-[#525B6C] border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">URL Path</th>
                <th className="px-4 py-3 font-medium">Meta Title</th>
                <th className="px-4 py-3 font-medium">Indexing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {data.services.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-mono">Service</td>
                  <td className="px-4 py-2.5 font-mono text-[#0968D5]">/services/{s.slug}</td>
                  <td className="px-4 py-2.5">{s.seo.metaTitle || s.name}</td>
                  <td className="px-4 py-2.5">{s.seo.noIndex ? "noindex" : "index"}</td>
                </tr>
              ))}
              {data.pages.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-mono">Page</td>
                  <td className="px-4 py-2.5 font-mono text-[#0968D5]">/{p.slug}</td>
                  <td className="px-4 py-2.5">{p.seo.metaTitle || p.title}</td>
                  <td className="px-4 py-2.5">{p.seo.noIndex ? "noindex" : "index"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // General Settings
  if (data.admin.staffRole !== "SUPER_ADMIN") {
    return (
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-[#525B6C]">
        General website settings are restricted to Super Admin accounts.
      </div>
    );
  }

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) {
      onToast("Website settings saved.");
      await onRefresh();
    } else {
      onToast("Failed to save settings.");
    }
  };

  return (
    <form onSubmit={saveSettings} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 space-y-4 text-xs">
      <h3 className="text-sm font-medium border-b border-slate-100 dark:border-white/10 pb-2">General Website Settings</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-medium mb-1">Website Name</label>
          <input value={settings.websiteName} onChange={(e) => setSettings({ ...settings, websiteName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" required />
        </div>
        <div>
          <label className="block font-medium mb-1">Tagline</label>
          <input value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
        </div>
        <div>
          <label className="block font-medium mb-1">Contact Number</label>
          <input value={settings.contactNumber} onChange={(e) => setSettings({ ...settings, contactNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
        </div>
        <div>
          <label className="block font-medium mb-1">WhatsApp Number</label>
          <input value={settings.whatsappNumber} onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
        </div>
        <div>
          <label className="block font-medium mb-1">Support Email</label>
          <input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
        </div>
        <div>
          <label className="block font-medium mb-1">Business Hours</label>
          <input value={settings.businessHours} onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
        </div>
      </div>
      <div>
        <label className="block font-medium mb-1">Business Address</label>
        <input value={settings.businessAddress} onChange={(e) => setSettings({ ...settings, businessAddress: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
      </div>
      <div>
        <label className="block font-medium mb-1">Footer Copyright</label>
        <input value={settings.footerCopyright} onChange={(e) => setSettings({ ...settings, footerCopyright: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
      </div>
      <button type="submit" className="px-5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Settings</button>
    </form>
  );
}
