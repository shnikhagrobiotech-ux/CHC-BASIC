"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  MessageCircle,
  PhoneCall,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { CustomerRecord, EnquiryRecord, EnquiryStatus, FinancialService, StaffRole } from "@/lib/types";
import type { AdminOverviewData, BankEntry } from "./admin-types";

const ENQUIRY_STATUSES: EnquiryStatus[] = [
  "New",
  "Contacted",
  "Interested",
  "Follow-up",
  "Converted",
  "Closed",
];

export function EnquiriesModule({
  enquiries,
  staffRole,
  onRefresh,
  onToast,
}: {
  enquiries: EnquiryRecord[];
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serviceFilter, setServiceFilter] = useState("ALL");
  const [staffFilter, setStaffFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    fullName: "",
    mobileNo: "",
    email: "",
    city: "Gurugram",
    interestedService: "Personal Loans",
    message: "",
  });

  const serviceOptions = useMemo(
    () => Array.from(new Set(enquiries.map((e) => e.interestedService).filter(Boolean))),
    [enquiries]
  );
  const staffOptions = useMemo(
    () => Array.from(new Set(enquiries.map((e) => e.assignedStaff).filter(Boolean))),
    [enquiries]
  );
  const sourceOptions = useMemo(
    () => Array.from(new Set(enquiries.map((e) => e.source).filter(Boolean))),
    [enquiries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (serviceFilter !== "ALL" && e.interestedService !== serviceFilter) return false;
      if (staffFilter !== "ALL" && e.assignedStaff !== staffFilter) return false;
      if (sourceFilter !== "ALL" && e.source !== sourceFilter) return false;
      if (dateFrom && e.createdAtIso && e.createdAtIso.slice(0, 10) < dateFrom) return false;
      if (dateTo && e.createdAtIso && e.createdAtIso.slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return (
        e.referenceNo.toLowerCase().includes(q) ||
        e.fullName.toLowerCase().includes(q) ||
        e.mobileNo.includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        (e.utmCampaign ?? "").toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, statusFilter, serviceFilter, staffFilter, sourceFilter, dateFrom, dateTo]);

  const todayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const hasFilters =
    search !== "" ||
    statusFilter !== "ALL" ||
    serviceFilter !== "ALL" ||
    staffFilter !== "ALL" ||
    sourceFilter !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setServiceFilter("ALL");
    setStaffFilter("ALL");
    setSourceFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const saveEnquiryUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selected.id,
        status: selected.status,
        followUpDate: selected.followUpDate,
        assignedStaff: selected.assignedStaff,
        internalNotes: selected.internalNotes,
      }),
    });
    if (res.ok) {
      onToast(`Updated enquiry ${selected.referenceNo}`);
      setSelected(null);
      await onRefresh();
    } else {
      onToast("Failed to update enquiry.");
    }
  };

  const createEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newForm),
    });
    if (res.ok) {
      onToast("Enquiry added.");
      setCreating(false);
      setNewForm({
        fullName: "",
        mobileNo: "",
        email: "",
        city: "Gurugram",
        interestedService: "Personal Loans",
        message: "",
      });
      await onRefresh();
    } else {
      const d = await res.json().catch(() => null);
      onToast(d?.statusMessage || "Unable to create enquiry.");
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!window.confirm("Delete this enquiry permanently?")) return;
    const res = await fetch(`/api/admin/enquiries?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onToast("Enquiry deleted.");
      setSelected(null);
      await onRefresh();
    } else {
      onToast("Delete restricted to Super Admin.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-900/[0.08] dark:border-white/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-[#111827] dark:text-white">
            Showing {filtered.length} of {enquiries.length} enquiries
          </div>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear filters</span>
              </button>
            )}
            {staffRole === "SUPER_ADMIN" && (
              <a
                href="/api/admin/enquiries?format=csv"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </a>
            )}
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Enquiry</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-[#F5F7FA] dark:bg-[#1A1E28]">
            <Search className="w-3.5 h-3.5 text-[#525B6C]" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ref, mobile, city..."
              className="bg-transparent text-xs outline-none w-full"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#1A1E28]"
          >
            <option value="ALL">All statuses</option>
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#1A1E28]"
          >
            <option value="ALL">All services</option>
            {serviceOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={staffFilter}
            onChange={(e) => {
              setStaffFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#1A1E28]"
          >
            <option value="ALL">All assignees</option>
            {staffOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#1A1E28]"
          >
            <option value="ALL">All sources</option>
            {sourceOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#525B6C]">
          <span>Date range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="Filter enquiries from date"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1A1E28]"
          />
          <span>to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="Filter enquiries to date"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1A1E28]"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-900/[0.08] dark:border-white/10 overflow-x-auto">
        {paginated.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#525B6C]">
            No enquiries match your current filters.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F7FA] dark:bg-[#1A1E28] text-[#525B6C] border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="px-4 py-3 font-medium">Ref &amp; Customer</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Source / UTM</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Follow-up</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {paginated.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-mono text-[11px] text-[#0968D5]">{e.referenceNo}</div>
                    <div className="font-medium text-[#111827] dark:text-white">{e.fullName}</div>
                    <div className="text-[11px] text-[#525B6C]">{e.city}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono">{e.mobileNo}</div>
                    <div className="text-[11px] text-[#525B6C]">{e.email || "No email"}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">{e.interestedService}</td>
                  <td className="px-4 py-3 text-[11px] text-[#525B6C]">
                    <div>{e.source}</div>
                    {e.utmCampaign && <div className="font-mono">utm: {e.utmCampaign}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#0968D5] font-medium">
                      {e.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#525B6C]">
                    <div className="flex items-center gap-1.5">
                      <span>{e.followUpDate || "—"}</span>
                      {e.followUpDate && e.followUpDate === todayIso && e.status !== "Closed" && e.status !== "Converted" && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-medium">Due today</span>
                      )}
                      {e.followUpDate && e.followUpDate < todayIso && e.status !== "Closed" && e.status !== "Converted" && (
                        <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-medium">Overdue</span>
                      )}
                    </div>
                    <div>{e.assignedStaff}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <a
                        href={`tel:+91${e.mobileNo}`}
                        title="Call customer"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-[#0968D5]" />
                      </a>
                      <a
                        href={`https://wa.me/91${e.mobileNo}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp customer"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                      </a>
                      <button
                        onClick={() => setSelected({ ...e })}
                        className="px-2.5 py-1.5 rounded-lg bg-[#111827] text-white text-[11px] font-medium cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#525B6C]">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Enquiry Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white dark:bg-[#11141C] w-full max-w-md h-full overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <span className="font-mono text-[#0968D5]">{selected.referenceNo}</span>
                <h3 className="text-base font-medium text-[#111827] dark:text-white">{selected.fullName}</h3>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#F5F7FA] dark:bg-[#1A1E28] p-3.5 rounded-xl space-y-1">
              <div><strong>Service:</strong> {selected.interestedService}</div>
              <div><strong>Mobile:</strong> +91 {selected.mobileNo}</div>
              <div><strong>Email:</strong> {selected.email || "—"}</div>
              <div><strong>City:</strong> {selected.city}</div>
              <div><strong>Source:</strong> {selected.source}</div>
              {selected.message && <div><strong>Message:</strong> {selected.message}</div>}
            </div>

            <form onSubmit={saveEnquiryUpdate} className="space-y-3">
              <div>
                <label className="block font-medium mb-1">Status</label>
                <select
                  value={selected.status}
                  onChange={(e) => setSelected({ ...selected, status: e.target.value as EnquiryStatus })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]"
                >
                  {ENQUIRY_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Follow-up Date</label>
                <input
                  type="date"
                  value={selected.followUpDate}
                  onChange={(e) => setSelected({ ...selected, followUpDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Assigned Staff</label>
                <input
                  value={selected.assignedStaff}
                  onChange={(e) => setSelected({ ...selected, assignedStaff: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Internal Notes</label>
                <textarea
                  rows={3}
                  value={selected.internalNotes}
                  onChange={(e) => setSelected({ ...selected, internalNotes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-transparent"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer"
                >
                  Save Changes
                </button>
                {staffRole === "SUPER_ADMIN" && (
                  <button
                    type="button"
                    onClick={() => deleteEnquiry(selected.id)}
                    className="h-9 px-3 rounded-lg border border-red-300 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Enquiry Modal */}
      {creating && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={createEnquiry}
            className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium">Add Manual Enquiry</h3>
              <button type="button" onClick={() => setCreating(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              placeholder="Full name"
              value={newForm.fullName}
              onChange={(e) => setNewForm({ ...newForm, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15"
              required
            />
            <input
              placeholder="10-digit mobile"
              maxLength={10}
              value={newForm.mobileNo}
              onChange={(e) => setNewForm({ ...newForm, mobileNo: e.target.value.replace(/\D/g, "") })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15"
              required
            />
            <input
              type="email"
              placeholder="Email (optional)"
              value={newForm.email}
              onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15"
            />
            <input
              placeholder="City"
              value={newForm.city}
              onChange={(e) => setNewForm({ ...newForm, city: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15"
            />
            <input
              placeholder="Interested service"
              value={newForm.interestedService}
              onChange={(e) => setNewForm({ ...newForm, interestedService: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15"
            />
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
              Create Enquiry
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function CustomersModule({
  customers,
  staffRole,
  onRefresh,
  onToast,
}: {
  customers: CustomerRecord[];
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = customers.filter((c) => {
    const query = q.trim().toLowerCase();
    if (!query) return true;
    return (
      c.fullName.toLowerCase().includes(query) ||
      c.emailId.toLowerCase().includes(query) ||
      c.mobileNo.includes(query) ||
      c.city.toLowerCase().includes(query)
    );
  });

  const toggleStatus = async (c: CustomerRecord) => {
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: c.id,
        status: c.status === "Active" ? "Inactive" : "Active",
      }),
    });
    if (res.ok) {
      onToast(`Customer ${c.fullName} updated.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-900/[0.08] dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-[#F5F7FA] dark:bg-[#1A1E28] min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-[#525B6C]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search customers..."
            className="bg-transparent text-xs outline-none w-full"
          />
        </div>
        {staffRole === "SUPER_ADMIN" && (
          <a
            href="/api/admin/customers?export=csv"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </a>
        )}
      </div>

      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-900/[0.08] dark:border-white/10 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#525B6C]">No customer records yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F7FA] dark:bg-[#1A1E28] text-[#525B6C] border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Email Verification</th>
                <th className="px-4 py-3 font-medium">Mobile</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#111827] dark:text-white">{c.fullName}</div>
                    <div className="text-[11px] text-[#525B6C]">{c.city} · {c.registeredAt}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{c.emailId || "—"}</div>
                    {c.emailId && (
                      <span className={`text-[11px] ${c.emailVerified ? "text-[#15803D]" : "text-[#525B6C]"}`}>
                        {c.emailVerified ? "Verified Email" : "Unverified"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono">{c.mobileNo || "—"}</div>
                    {c.mobileNo && (
                      <span className="text-[11px] text-[#525B6C]">
                        {c.mobileVerified ? "Verified" : "Unverified contact"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{c.source}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full font-medium ${c.status === "Active" ? "bg-[#ECFDF5] text-[#15803D]" : "bg-slate-100 text-slate-600"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleStatus(c)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 text-[11px] cursor-pointer"
                    >
                      {c.status === "Active" ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function ServicesModule({
  services,
  staffRole,
  onRefresh,
  onToast,
}: {
  services: FinancialService[];
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<Partial<FinancialService> | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [pubFilter, setPubFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services
      .filter((s) => {
        if (catFilter !== "ALL" && s.category !== catFilter) return false;
        if (pubFilter === "PUBLISHED" && !s.active) return false;
        if (pubFilter === "UNPUBLISHED" && s.active) return false;
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.slug.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }, [services, search, catFilter, pubFilter]);

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const res = await fetch("/api/admin/services", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      onToast(isNew ? "Service created." : "Service updated.");
      setEditing(null);
      await onRefresh();
    } else {
      const d = await res.json().catch(() => null);
      onToast(d?.statusMessage || "Failed to save service.");
    }
  };

  const toggleActive = async (s: FinancialService) => {
    const actionLabel = s.active ? "unpublish" : "publish";
    if (!window.confirm(`Confirm ${actionLabel} "${s.name}" on the public website?`)) return;
    const res = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: s.id, active: !s.active }),
    });
    if (res.ok) {
      onToast(`${s.name} ${!s.active ? "published" : "unpublished"}.`);
      await onRefresh();
    }
  };

  const updateOrder = async (s: FinancialService, delta: -1 | 1) => {
    const nextOrder = Math.max(1, s.displayOrder + delta);
    const res = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: s.id, displayOrder: nextOrder }),
    });
    if (res.ok) {
      onToast(`Updated display order for ${s.name}.`);
      await onRefresh();
    }
  };

  const deleteService = async (s: FinancialService) => {
    if (!window.confirm(`Delete service "${s.name}"? Services with existing enquiries cannot be deleted.`)) return;
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(s.id)}`, { method: "DELETE" });
    const d = await res.json().catch(() => null);
    if (res.ok) {
      onToast("Service deleted.");
      await onRefresh();
    } else {
      onToast(d?.statusMessage || "Unable to delete service.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-900/[0.08] dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-[#F5F7FA] dark:bg-[#1A1E28] min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#525B6C]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              className="bg-transparent text-xs outline-none w-full"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#1A1E28]"
          >
            <option value="ALL">All categories</option>
            <option value="Loans">Loans</option>
            <option value="Credit Cards">Credit Cards</option>
            <option value="Credit Score">Credit Score</option>
            <option value="Credit Improvement">Credit Improvement</option>
            <option value="Investments">Investments</option>
          </select>
          <select
            value={pubFilter}
            onChange={(e) => setPubFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#1A1E28]"
          >
            <option value="ALL">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="UNPUBLISHED">Unpublished</option>
          </select>
        </div>

        <button
          onClick={() =>
            setEditing({
              name: "",
              category: "Loans",
              slug: "",
              shortDescription: "",
              detailedDescription: "",
              eligibilityInfo: "",
              ctaLabel: "Get Financial Assistance",
              ctaDestination: "/enquiry",
              active: true,
              displayOrder: services.length + 1,
            })
          }
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Service</span>
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((s) => (
          <div key={s.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-900/[0.08] dark:border-white/10 p-5 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-mono text-[#0968D5]">{s.category} · Order #{s.displayOrder}</span>
                <h3 className="text-base font-medium text-[#111827] dark:text-white mt-0.5">{s.name}</h3>
                <p className="text-xs text-[#525B6C]">/services/{s.slug} · Updated {s.updatedAt}</p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${s.active ? "bg-[#ECFDF5] text-[#15803D]" : "bg-slate-100 text-slate-600"}`}>
                {s.active ? "Published" : "Unpublished"}
              </span>
            </div>
            <p className="text-[13px] text-[#4B5565] dark:text-[#A3A9B8] line-clamp-2">{s.shortDescription}</p>
            <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-white/10 text-xs">
              <button onClick={() => setEditing(s)} className="h-8 px-3 rounded-lg border border-slate-200 dark:border-white/10 font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5">
                Edit
              </button>
              <button onClick={() => toggleActive(s)} className="h-8 px-3 rounded-lg border border-slate-200 dark:border-white/10 font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5">
                {s.active ? "Unpublish" : "Publish"}
              </button>
              <a href={`/services/${s.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-slate-200 dark:border-white/10 font-medium hover:bg-slate-50 dark:hover:bg-white/5">
                <Eye className="w-3.5 h-3.5" /> Preview
              </a>
              <button onClick={() => updateOrder(s, -1)} title="Move up" className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => updateOrder(s, 1)} title="Move down" className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              {staffRole === "SUPER_ADMIN" && (
                <button onClick={() => deleteService(s)} title="Delete service" className="ml-auto p-1.5 text-red-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={saveService} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium">{editing.id ? "Edit Service" : "Create Service"}</h3>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input placeholder="Service name" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <div className="grid grid-cols-2 gap-2">
              <select value={editing.category ?? "Loans"} onChange={(e) => setEditing({ ...editing, category: e.target.value as FinancialService["category"] })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]">
                <option value="Loans">Loans</option>
                <option value="Credit Cards">Credit Cards</option>
                <option value="Credit Score">Credit Score</option>
                <option value="Credit Improvement">Credit Improvement</option>
                <option value="Investments">Investments</option>
              </select>
              <input placeholder="Slug (auto if blank)" value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            </div>
            <textarea rows={2} placeholder="Short description" value={editing.shortDescription ?? ""} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <textarea rows={3} placeholder="Detailed description" value={editing.detailedDescription ?? ""} onChange={(e) => setEditing({ ...editing, detailedDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <textarea rows={2} placeholder="General eligibility info" value={editing.eligibilityInfo ?? ""} onChange={(e) => setEditing({ ...editing, eligibilityInfo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="CTA Label" value={editing.ctaLabel ?? ""} onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
              <input placeholder="CTA Destination" value={editing.ctaDestination ?? ""} onChange={(e) => setEditing({ ...editing, ctaDestination: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            </div>
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Service</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function ProductsAndBanksModule({
  mode,
  data,
  staffRole,
  onRefresh,
  onToast,
}: {
  mode: "products" | "banks";
  data: AdminOverviewData;
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [editingProd, setEditingProd] = useState<Record<string, unknown> | null>(null);
  const [editingBank, setEditingBank] = useState<Partial<BankEntry> | null>(null);

  if (mode === "banks") {
    const saveBank = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingBank) return;
      const isNew = !editingBank.id;
      const res = await fetch("/api/admin/banks", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingBank),
      });
      if (res.ok) {
        onToast(isNew ? "Bank added." : "Bank updated.");
        setEditingBank(null);
        await onRefresh();
      } else {
        onToast("Failed to save bank.");
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            onClick={() => setEditingBank({ name: "", category: "Bank", isVerifiedPartner: false, active: true })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Bank / NBFC
          </button>
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          {data.banks.length === 0 ? (
            <div className="md:col-span-2 bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-8 text-center text-[#525B6C]">
              No banks or NBFCs configured yet.
            </div>
          ) : (
            data.banks.map((b) => (
              <div key={b.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono text-[#0968D5]">{b.category}</span>
                  <h4 className="text-sm font-medium">{b.name}</h4>
                  <span className="text-[11px] text-[#525B6C]">
                    {b.isVerifiedPartner ? "Verified Partner" : "Directory Listing"} · {b.active ? "Active" : "Hidden"}
                  </span>
                </div>
                <button onClick={() => setEditingBank(b)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer">
                  Edit
                </button>
              </div>
            ))
          )}
        </div>
        {editingBank && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form onSubmit={saveBank} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
              <div className="flex justify-between"><h3 className="text-base font-medium">Bank / NBFC</h3><button type="button" onClick={() => setEditingBank(null)}><X className="w-4 h-4" /></button></div>
              <input placeholder="Institution Name" value={editingBank.name ?? ""} onChange={(e) => setEditingBank({ ...editingBank, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
              <select value={editingBank.category ?? "Bank"} onChange={(e) => setEditingBank({ ...editingBank, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]">
                <option value="Bank">Bank</option>
                <option value="NBFC">NBFC</option>
                <option value="Card Issuer">Card Issuer</option>
              </select>
              <input placeholder="Website URL" value={editingBank.websiteUrl ?? ""} onChange={(e) => setEditingBank({ ...editingBank, websiteUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
              <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(editingBank.isVerifiedPartner)} onChange={(e) => setEditingBank({ ...editingBank, isVerifiedPartner: e.target.checked })} /> Verified Partner</label>
              <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Institution</button>
            </form>
          </div>
        )}
      </div>
    );
  }

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd) return;
    const isNew = !editingProd.id;
    const res = await fetch("/api/admin/products", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingProd),
    });
    if (res.ok) {
      onToast(isNew ? "Product created." : "Product updated.");
      setEditingProd(null);
      await onRefresh();
    } else {
      onToast("Failed to save product.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setEditingProd({ name: "", category: "Personal Loan", lenderName: "", interestRateOrApr: "", fees: "", description: "", active: true, featured: false })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Informational Product
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4 text-xs">
        {data.products.map((p) => (
          <div key={p.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-mono text-[#0968D5]">{p.category} · {p.lenderName}</span>
                <h4 className="text-sm font-medium">{p.name}</h4>
              </div>
              <span className={`px-2 py-0.5 rounded-full ${p.active ? "bg-[#ECFDF5] text-[#15803D]" : "bg-slate-100 text-slate-600"}`}>
                {p.active ? "Active" : "Disabled"}
              </span>
            </div>
            <p className="text-[#4B5565] dark:text-[#A3A9B8]">{p.interestRateOrApr} · Fees: {p.fees}</p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
              <button onClick={() => setEditingProd(p as unknown as Record<string, unknown>)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer">Edit</button>
              <button
                onClick={async () => {
                  await fetch("/api/admin/products", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: p.id, active: !p.active }),
                  });
                  await onRefresh();
                }}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer"
              >
                {p.active ? "Disable" : "Enable"}
              </button>
              {staffRole === "SUPER_ADMIN" && (
                <button
                  onClick={async () => {
                    if (!window.confirm("Delete this product?")) return;
                    await fetch(`/api/admin/products?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
                    await onRefresh();
                  }}
                  className="ml-auto text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {editingProd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={saveProduct} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex justify-between"><h3 className="text-base font-medium">Financial Product</h3><button type="button" onClick={() => setEditingProd(null)}><X className="w-4 h-4" /></button></div>
            <input placeholder="Product Name" value={String(editingProd.name ?? "")} onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <input placeholder="Lender Name" value={String(editingProd.lenderName ?? "")} onChange={(e) => setEditingProd({ ...editingProd, lenderName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Interest / APR" value={String(editingProd.interestRateOrApr ?? "")} onChange={(e) => setEditingProd({ ...editingProd, interestRateOrApr: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
              <input placeholder="Fees" value={String(editingProd.fees ?? "")} onChange={(e) => setEditingProd({ ...editingProd, fees: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            </div>
            <textarea rows={2} placeholder="Description" value={String(editingProd.description ?? "")} onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(editingProd.featured)} onChange={(e) => setEditingProd({ ...editingProd, featured: e.target.checked })} /> Featured on Homepage</label>
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Product</button>
          </form>
        </div>
      )}
    </div>
  );
}
