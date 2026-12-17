"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  Lock,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type {
  AuditLogEntry,
  BureauType,
  CustomerLead,
  DisputeFixItem,
  LeadApplication,
  OfferItem,
  SupportTicket,
  UserRole,
} from "@/lib/types";
import AdminMfaModal from "@/components/AdminMfaModal";

type AdminTab = "leads" | "fixes" | "applications" | "support" | "audit";

interface OverviewMetrics {
  totalLeads: number;
  activeLeads: number;
  totalFixes: number;
  openFixes: number;
  totalApplications: number;
  pendingApps: number;
  openTickets: number;
}

const LEAD_STAGES: CustomerLead["stage"][] = [
  "New",
  "Contacted",
  "Qualified",
  "Converted",
  "Dropped",
];

const FIX_STATUSES: DisputeFixItem["status"][] = [
  "Open",
  "Raised with Bureau",
  "In Progress",
  "Fixed",
  "Rejected",
];

const APP_STATUSES: LeadApplication["status"][] = [
  "Submitted",
  "Under Review",
  "In Progress",
  "Docs Pending",
  "Approved",
  "Rejected",
];

const TICKET_STATUSES: SupportTicket["status"][] = ["Open", "In Review", "Resolved"];

function getLeadRecommendation(lead: CustomerLead) {
  if (lead.cibilScore < 720) {
    return {
      label: "Recommend ScoreFix First",
      tone: "bg-amber-50 text-amber-800 border-amber-200",
      suggestedOfferId: "off_sbm_stepup",
    };
  }
  if (lead.cibilScore >= 780) {
    return {
      label: "Fast-Track Pre-Approved",
      tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
      suggestedOfferId: "off_hdfc_millennia",
    };
  }
  return {
    label: "Standard Eligibility",
    tone: "bg-blue-50 text-[#0066FF] border-blue-200",
    suggestedOfferId: "off_hdfc_pl",
  };
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);

  const [tab, setTab] = useState<AdminTab>("leads");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState("");
  const [mfaModalOpen, setMfaModalOpen] = useState(false);

  const [metrics, setMetrics] = useState<OverviewMetrics>({
    totalLeads: 0,
    activeLeads: 0,
    totalFixes: 0,
    openFixes: 0,
    totalApplications: 0,
    pendingApps: 0,
    openTickets: 0,
  });
  const [leads, setLeads] = useState<CustomerLead[]>([]);
  const [fixes, setFixes] = useState<DisputeFixItem[]>([]);
  const [applications, setApplications] = useState<LeadApplication[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Create modals
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [fixModalOpen, setFixModalOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);

  // Edit / Convert modals
  const [editingLead, setEditingLead] = useState<CustomerLead | null>(null);
  const [editingFix, setEditingFix] = useState<DisputeFixItem | null>(null);
  const [editingApp, setEditingApp] = useState<LeadApplication | null>(null);
  const [editingTicket, setEditingTicket] = useState<SupportTicket | null>(null);
  const [convertingLead, setConvertingLead] = useState<CustomerLead | null>(null);
  const [convertOfferId, setConvertOfferId] = useState("off_hdfc_pl");
  const [convertAmount, setConvertAmount] = useState("₹5,00,000");
  const [convertNote, setConvertNote] = useState("");

  // Create Lead form state
  const [leadForm, setLeadForm] = useState({
    customerName: "",
    mobileNo: "",
    city: "Gurugram",
    productInterest: "Personal Loan",
    cibilScore: "765",
    monthlyIncome: "85000",
    source: "Web Organic" as CustomerLead["source"],
    assignedTo: "Neha Kapoor",
    notes: "",
  });

  // Create Fix form state
  const [fixForm, setFixForm] = useState({
    bureau: "CIBIL" as BureauType,
    customerName: "Aarav Sharma",
    account: "",
    issue: "",
    impact: "Resolving could add +10 to +15 points",
    priority: "High" as DisputeFixItem["priority"],
    adminNote: "",
  });

  // Create App form state
  const [appForm, setAppForm] = useState({
    bannerTitle: "",
    lenderName: "HDFC Bank",
    productType: "Credit Card",
    amountOrLimit: "₹3,00,000",
    status: "Under Review" as LeadApplication["status"],
    reviewerNote: "",
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const fetchOverview = async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/overview");
      const data = await res.json();
      if (res.ok && data?.status && data.response) {
        setMetrics(data.response.metrics);
        setLeads(data.response.customerLeads ?? []);
        setFixes(data.response.fixes ?? []);
        setApplications(data.response.applications ?? []);
        setOffers(data.response.offers ?? []);
        setTickets(data.response.tickets ?? []);
        setAuditLogs(data.response.auditLogs ?? []);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const loadSessionAndData = () => {
      fetch("/api/admin/auth/session")
        .then((r) => r.json())
        .then(async (sessRes) => {
          if (cancelled) return;
          const auth = Boolean(sessRes?.response?.authenticated);
          const sessRole: UserRole | null = sessRes?.response?.role ?? (auth ? "USER" : null);
          setAuthenticated(auth);
          setRole(sessRole);
          setAuthLoading(false);

          if (!auth) {
            router.replace("/admin/login");
            return;
          }

          if (auth && sessRole === "ADMIN") {
            const ovRes = await fetch("/api/admin/overview");
            const ovData = await ovRes.json();
            if (!cancelled && ovRes.ok && ovData?.status && ovData.response) {
              setMetrics(ovData.response.metrics);
              setLeads(ovData.response.customerLeads ?? []);
              setFixes(ovData.response.fixes ?? []);
              setApplications(ovData.response.applications ?? []);
              setOffers(ovData.response.offers ?? []);
              setTickets(ovData.response.tickets ?? []);
              setAuditLogs(ovData.response.auditLogs ?? []);
            }
          }
        })
        .catch(() => {
          if (!cancelled) setAuthLoading(false);
        });
    };

    loadSessionAndData();
    window.addEventListener("chc-auth-changed", loadSessionAndData);
    return () => {
      cancelled = true;
      window.removeEventListener("chc-auth-changed", loadSessionAndData);
    };
  }, [router]);

  const handleAdminLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setRole(null);
    router.push("/admin/login");
    router.refresh();
  };

  const openConvertModal = (lead: CustomerLead) => {
    const rec = getLeadRecommendation(lead);
    const matched = offers.find((o) => o.offerId === rec.suggestedOfferId) ?? offers[0];
    setConvertingLead(lead);
    setConvertOfferId(matched?.offerId ?? "off_hdfc_pl");
    setConvertAmount(matched?.maxLimitOrAmount ?? "₹5,00,000");
    setConvertNote(`Matched (${rec.label}) for CIBIL ${lead.cibilScore}.`);
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(leadForm),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      setLeadModalOpen(false);
      setLeadForm({
        customerName: "",
        mobileNo: "",
        city: "Gurugram",
        productInterest: "Personal Loan",
        cibilScore: "765",
        monthlyIncome: "85000",
        source: "Web Organic",
        assignedTo: "Neha Kapoor",
        notes: "",
      });
      await fetchOverview();
      notify("New customer lead created.");
    }
  };

  const handleLeadUpdate = async (
    id: string,
    payload: Partial<CustomerLead> & {
      action?: "convert";
      offerId?: string;
      amountOrLimit?: string;
      reviewerNote?: string;
    }
  ) => {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      await fetchOverview();
      notify(
        payload.action === "convert"
          ? "Lead converted to active Application."
          : "Lead updated."
      );
    }
  };

  const handleDeleteLead = async (id: string) => {
    const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetchOverview();
      notify("Lead deleted.");
    }
  };

  const handleCreateFix = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/fixes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fixForm),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      setFixModalOpen(false);
      setFixForm({
        bureau: "CIBIL",
        customerName: "Aarav Sharma",
        account: "",
        issue: "",
        impact: "Resolving could add +10 to +15 points",
        priority: "High",
        adminNote: "",
      });
      await fetchOverview();
      notify("ScoreFix issue logged.");
    }
  };

  const handleFixUpdate = async (
    id: string,
    payload: Partial<DisputeFixItem> & { applyScoreBoost?: boolean }
  ) => {
    const res = await fetch("/api/admin/fixes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      await fetchOverview();
      notify(
        payload.applyScoreBoost
          ? "Marked Fixed & applied +12 pts ScoreFix boost."
          : "ScoreFix status updated."
      );
    }
  };

  const handleDeleteFix = async (id: string) => {
    const res = await fetch(`/api/admin/fixes?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetchOverview();
      notify("ScoreFix entry deleted.");
    }
  };

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(appForm),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      setAppModalOpen(false);
      setAppForm({
        bannerTitle: "",
        lenderName: "HDFC Bank",
        productType: "Credit Card",
        amountOrLimit: "₹3,00,000",
        status: "Under Review",
        reviewerNote: "",
      });
      await fetchOverview();
      notify("Application added.");
    }
  };

  const handleApplicationUpdate = async (
    leadId: string,
    payload: Partial<LeadApplication>
  ) => {
    const res = await fetch("/api/admin/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, ...payload }),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      await fetchOverview();
      notify(`Application ${leadId} updated.`);
    }
  };

  const handleDeleteApplication = async (leadId: string) => {
    const res = await fetch(
      `/api/admin/applications?leadId=${encodeURIComponent(leadId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      await fetchOverview();
      notify("Application removed.");
    }
  };

  const handleTicketUpdate = async (
    ticketId: string,
    payload: Partial<SupportTicket>
  ) => {
    const res = await fetch("/api/admin/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, ...payload }),
    });
    const data = await res.json();
    if (res.ok && data?.status) {
      await fetchOverview();
      notify(`Ticket ${ticketId} updated.`);
    }
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== "ALL" && l.stage !== statusFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.mobileNo.includes(q) ||
        l.productInterest.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter]);

  const filteredFixes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fixes.filter((f) => {
      if (statusFilter !== "ALL" && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.customerName.toLowerCase().includes(q) ||
        f.account.toLowerCase().includes(q) ||
        f.issue.toLowerCase().includes(q) ||
        f.bureau.toLowerCase().includes(q)
      );
    });
  }, [fixes, search, statusFilter]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.bannerTitle.toLowerCase().includes(q) ||
        a.lenderName.toLowerCase().includes(q) ||
        a.referenceNo.toLowerCase().includes(q) ||
        a.leadId.toLowerCase().includes(q)
      );
    });
  }, [applications, search, statusFilter]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.ticketId.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.message.toLowerCase().includes(q)
      );
    });
  }, [tickets, search, statusFilter]);

  const filteredAudit = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((a) => {
      if (statusFilter !== "ALL" && a.entityType !== statusFilter) return false;
      if (!q) return true;
      return (
        a.actor.toLowerCase().includes(q) ||
        a.entityId.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, search, statusFilter]);

  const exportCsv = () => {
    let headers: string[] = [];
    let rows: unknown[][] = [];

    if (tab === "leads") {
      headers = ["ID", "Name", "Mobile", "City", "Product", "CIBIL", "Income", "Advisor", "Stage"];
      rows = filteredLeads.map((l) => [
        l.id,
        l.customerName,
        l.mobileNo,
        l.city,
        l.productInterest,
        l.cibilScore,
        l.monthlyIncome,
        l.assignedTo,
        l.stage,
      ]);
    } else if (tab === "fixes") {
      headers = ["ID", "Bureau", "Customer", "Account", "Issue", "Priority", "Status", "Note"];
      rows = filteredFixes.map((f) => [
        f.id,
        f.bureau,
        f.customerName,
        f.account,
        f.issue,
        f.priority,
        f.status,
        f.adminNote,
      ]);
    } else if (tab === "applications") {
      headers = ["Reference", "LeadID", "Product", "Lender", "Limit", "Status", "ReviewerNote"];
      rows = filteredApps.map((a) => [
        a.referenceNo,
        a.leadId,
        a.bannerTitle,
        a.lenderName,
        a.amountOrLimit,
        a.status,
        a.reviewerNote ?? "",
      ]);
    } else if (tab === "support") {
      headers = ["TicketID", "Category", "Subject", "Status", "CreatedAt", "AdminReply"];
      rows = filteredTickets.map((t) => [
        t.ticketId,
        t.category,
        t.subject,
        t.status,
        t.createdAt,
        t.adminReply ?? "",
      ]);
    } else {
      headers = ["AuditID", "Actor", "EntityType", "EntityID", "Action", "Summary", "Timestamp"];
      rows = filteredAudit.map((a) => [
        a.id,
        a.actor,
        a.entityType,
        a.entityId,
        a.action,
        a.summary,
        a.timestamp,
      ]);
    }

    const csv = [headers, ...rows]
      .map((r) => r.map(escapeCsvCell).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `credit-help-center-${tab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} ${tab} rows to CSV.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      {/* Dedicated Admin Portal Header */}
      <header className="bg-[#11141C] text-[#EEF0F5] border-b border-white/[0.08] sticky top-0 z-40">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/admin" className="flex items-center gap-2.5 shrink-0">
            <div className="bg-white rounded-lg p-1">
              <Image
                src="/credit-help-center-logo.jpg"
                alt="Credit Help Center logo"
                width={32}
                height={32}
                priority
                className="h-8 w-8 object-contain rounded"
              />
            </div>
            <div className="leading-tight">
              <span className="text-sm font-medium text-white block">Credit Help Center</span>
              <span className="text-xs text-[#A3A9B8] block">Internal operations</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {authenticated && role === "ADMIN" && (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-md bg-[#1A1E28] text-[#4CC38A] border border-white/[0.08]">
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>CreditOps Admin</span>
                </span>
                <button
                  onClick={handleAdminLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-white/[0.08] text-xs font-medium cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Sign out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {authLoading ? (
          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-14 flex flex-col items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0968D5] pb-spin" />
            <p className="text-xs text-[#525B6C] mt-3">Checking admin session...</p>
          </div>
        ) : !authenticated ? (
          <div className="max-w-lg mx-auto bg-white rounded-xl border border-slate-900/[0.08] p-8 text-center shadow-[0_1px_2px_rgba(17,24,39,0.05)] mt-8">
            <div className="w-10 h-10 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.08] text-[#4B5565] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-xl font-medium text-[#111827]">Admin sign in required</h1>
            <p className="text-xs text-[#4B5565] mt-2 mb-6 leading-relaxed">
              Sign in on the dedicated Admin Login page to manage customer leads, ScoreFix disputes, and applications.
            </p>
            <Link
              href="/admin/login"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-sm font-medium transition-colors"
            >
              Go to admin login →
            </Link>
          </div>
        ) : role !== "ADMIN" ? (
          <div className="max-w-lg mx-auto bg-white rounded-xl border border-[#DC2626]/25 p-8 text-center shadow-[0_1px_2px_rgba(17,24,39,0.05)] mt-8">
            <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <span className="inline-block text-xs font-mono text-[#DC2626] mb-1">
              403 · Role access denied
            </span>
            <h1 className="text-xl font-medium text-[#111827]">Admin role required</h1>
            <p className="text-xs text-[#4B5565] mt-2 mb-6 leading-relaxed">
              You are currently signed in with the <strong className="font-medium text-[#111827]">{role ?? "USER"}</strong> role. Only{" "}
              <strong className="font-medium text-[#111827]">ADMIN</strong> accounts can access Leads, Score Fixes, and Application Operations.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/admin/login"
                className="px-4 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium transition-colors"
              >
                Go to admin login
              </Link>
              <Link
                href="/myaccount/dashboard"
                className="px-4 py-2 rounded-lg border border-slate-900/[0.1] text-[#111827] hover:bg-[#F5F7FA] text-xs font-medium transition-colors"
              >
                Return to customer MyAccount
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Admin Header Banner */}
            <div className="bg-[#11141C] border border-white/10 text-[#EEF0F5] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#A3A9B8] mb-1">
                  Admin role · Full operations access
                </p>
                <h1 className="text-2xl font-medium text-white tracking-[-0.02em]">
                  Credit Help Center — Operations console
                </h1>
                <p className="text-xs text-[#A3A9B8] mt-1">
                  Manage inbound customer leads, ScoreFix bureau disputes, applications, support tickets, and audit history.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setMfaModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-white/[0.08] text-xs font-medium cursor-pointer transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#4CC38A]" strokeWidth={1.5} />
                  <span>MFA Security</span>
                </button>
                <button
                  onClick={fetchOverview}
                  disabled={loadingData}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-white/[0.08] text-xs font-medium cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "pb-spin" : ""}`} strokeWidth={1.5} />
                  <span>Sync data</span>
                </button>
                <button
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#EEF0F5] text-[#11141C] hover:bg-white text-xs font-medium cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {toast && (
              <div className="rounded-xl bg-[#ECFDF5] border border-[#16A34A]/25 px-4 py-2.5 text-xs font-medium text-[#15803D] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>{toast}</span>
              </div>
            )}

            {/* KPI Overview Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              <div className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#525B6C]">Customer leads</span>
                  <Users className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
                </div>
                <p className="text-2xl font-medium text-[#111827] mt-2">{metrics.totalLeads}</p>
                <p className="text-xs text-[#525B6C] mt-1">
                  {metrics.activeLeads} active in pipeline
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#525B6C]">ScoreFix issues</span>
                  <Wrench className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
                </div>
                <p className="text-2xl font-medium text-[#111827] mt-2">{metrics.totalFixes}</p>
                <p className="text-xs text-[#DC2626] mt-1">
                  {metrics.openFixes} open disputes
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#525B6C]">Applications</span>
                  <FileCheck2 className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
                </div>
                <p className="text-2xl font-medium text-[#111827] mt-2">
                  {metrics.totalApplications}
                </p>
                <p className="text-xs text-[#525B6C] mt-1">
                  {metrics.pendingApps} awaiting decision
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#525B6C]">Support queue</span>
                  <AlertTriangle className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
                </div>
                <p className="text-2xl font-medium text-[#111827] mt-2">{metrics.openTickets}</p>
                <p className="text-xs text-[#525B6C] mt-1">Open customer tickets</p>
              </div>
            </section>

            {/* Management Tabs + Search Bar */}
            <section className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-900/[0.08] flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex flex-wrap bg-[#F5F7FA] p-1 rounded-xl border border-slate-900/[0.08] gap-1">
                  {[
                    { id: "leads" as const, label: `Leads (${leads.length})` },
                    { id: "fixes" as const, label: `Score fixes (${fixes.length})` },
                    { id: "applications" as const, label: `Applications (${applications.length})` },
                    { id: "support" as const, label: `Support queue (${tickets.length})` },
                    { id: "audit" as const, label: `Audit log (${auditLogs.length})` },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setTab(t.id);
                        setStatusFilter("ALL");
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        tab === t.id
                          ? "bg-[#111827] text-white"
                          : "text-[#4B5565] hover:text-[#111827]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#525B6C] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search"
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-900/[0.12] text-xs outline-none focus:border-[#0968D5] w-48"
                    />
                  </div>

                  <select
                    aria-label="Filter status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    {(tab === "leads"
                      ? LEAD_STAGES
                      : tab === "fixes"
                      ? FIX_STATUSES
                      : tab === "applications"
                      ? APP_STATUSES
                      : tab === "support"
                      ? TICKET_STATUSES
                      : ["Lead", "ScoreFix", "Application", "Support"]
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  {(tab === "leads" || tab === "fixes" || tab === "applications") && (
                    <button
                      onClick={() => {
                        if (tab === "leads") setLeadModalOpen(true);
                        else if (tab === "fixes") setFixModalOpen(true);
                        else setAppModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {tab === "leads"
                          ? "Add Lead"
                          : tab === "fixes"
                          ? "Log Fix"
                          : "New Application"}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tab 1: Customer Leads */}
              {tab === "leads" && (
                <div className="overflow-x-auto p-4 sm:p-5">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 pr-4">Lead</th>
                        <th className="py-2.5 pr-4">Product &amp; Credit Hint</th>
                        <th className="py-2.5 pr-4">Assignee &amp; Notes</th>
                        <th className="py-2.5 pr-4">Stage</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLeads.map((l) => {
                        const rec = getLeadRecommendation(l);
                        return (
                          <tr key={l.id} className="align-top">
                            <td className="py-3.5 pr-4">
                              <p className="font-bold text-[#052F5F]">{l.customerName}</p>
                              <p className="text-[11px] text-slate-500">
                                {l.id} • +91 {l.mobileNo} • {l.city}
                              </p>
                              <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                                {l.source}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4">
                              <p className="font-semibold text-[#1C1D1F]">{l.productInterest}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                CIBIL: <strong>{l.cibilScore}</strong> • Income: ₹
                                {l.monthlyIncome.toLocaleString("en-IN")}/mo
                              </p>
                              <span
                                className={`inline-block mt-1.5 text-[11px] font-medium px-2 py-0.5 rounded border ${rec.tone}`}
                              >
                                {rec.label}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 max-w-xs">
                              <p className="font-medium text-[#052F5F]">{l.assignedTo}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {l.notes || "No remarks"}
                              </p>
                            </td>
                            <td className="py-3.5 pr-4">
                              <select
                                aria-label={`Stage for ${l.customerName}`}
                                value={l.stage}
                                onChange={(e) =>
                                  handleLeadUpdate(l.id, {
                                    stage: e.target.value as CustomerLead["stage"],
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-[#FAFBFD]"
                              >
                                {LEAD_STAGES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                              {l.stage !== "Converted" && (
                                <button
                                  onClick={() => openConvertModal(l)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F0FE] hover:bg-[#0066FF] hover:text-white text-[#0066FF] text-[11px] font-semibold cursor-pointer transition-colors"
                                >
                                  <ArrowRightLeft className="w-3 h-3" />
                                  <span>Convert to App</span>
                                </button>
                              )}
                              <button
                                onClick={() => setEditingLead(l)}
                                aria-label={`Edit lead ${l.id}`}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066FF] hover:bg-[#F2F7FF] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteLead(l.id)}
                                aria-label={`Delete lead ${l.id}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredLeads.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            No leads match the current filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 2: ScoreFix Disputes */}
              {tab === "fixes" && (
                <div className="overflow-x-auto p-4 sm:p-5">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 pr-4">Account &amp; Bureau</th>
                        <th className="py-2.5 pr-4">Dispute Issue &amp; Impact</th>
                        <th className="py-2.5 pr-4">Admin Note</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredFixes.map((f) => (
                        <tr key={f.id} className="align-top">
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-[#052F5F]">{f.account}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {f.customerName} • <strong>{f.bureau}</strong> •{" "}
                              <span
                                className={
                                  f.priority === "High"
                                    ? "text-rose-600 font-semibold"
                                    : "text-amber-600 font-semibold"
                                }
                              >
                                {f.priority} Priority
                              </span>
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 max-w-sm">
                            <p className="font-medium text-[#1C1D1F]">{f.issue}</p>
                            <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                              {f.impact}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 max-w-xs text-[11px] text-slate-600">
                            {f.adminNote || "Pending review"}
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Updated: {f.updatedAt}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <select
                              aria-label={`Fix status for ${f.id}`}
                              value={f.status}
                              onChange={(e) =>
                                handleFixUpdate(f.id, {
                                  status: e.target.value as DisputeFixItem["status"],
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-[#FAFBFD]"
                            >
                              {FIX_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                            {f.status !== "Fixed" && (
                              <button
                                onClick={() =>
                                  handleFixUpdate(f.id, {
                                    status: "Fixed",
                                    applyScoreBoost: true,
                                    adminNote: `Resolved with ${f.bureau} bureau (+12 pts applied).`,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 text-[11px] font-semibold cursor-pointer transition-colors"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Mark Fixed (+12 pts)</span>
                              </button>
                            )}
                            <button
                              onClick={() => setEditingFix(f)}
                              aria-label={`Edit fix ${f.id}`}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066FF] hover:bg-[#F2F7FF] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteFix(f.id)}
                              aria-label={`Delete fix ${f.id}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredFixes.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            No ScoreFix disputes match the current filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 3: Applications */}
              {tab === "applications" && (
                <div className="overflow-x-auto p-4 sm:p-5">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 pr-4">Reference</th>
                        <th className="py-2.5 pr-4">Product &amp; Lender</th>
                        <th className="py-2.5 pr-4">Amount / Limit</th>
                        <th className="py-2.5 pr-4">Reviewer Note</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredApps.map((a) => (
                        <tr key={a.leadId} className="align-top">
                          <td className="py-3.5 pr-4">
                            <p className="font-mono font-bold text-[#052F5F]">{a.referenceNo}</p>
                            <p className="text-[11px] text-slate-400">{a.createdAt}</p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#1C1D1F]">{a.bannerTitle}</p>
                            <p className="text-[11px] text-slate-500">
                              {a.lenderName} • {a.productType}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-[#052F5F]">
                            {a.amountOrLimit}
                          </td>
                          <td className="py-3.5 pr-4 max-w-xs text-[11px] text-slate-600">
                            {a.reviewerNote || "Submitted via customer portal"}
                          </td>
                          <td className="py-3.5 pr-4">
                            <select
                              aria-label={`Application status for ${a.referenceNo}`}
                              value={a.status}
                              onChange={(e) =>
                                handleApplicationUpdate(a.leadId, {
                                  status: e.target.value as LeadApplication["status"],
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-[#FAFBFD]"
                            >
                              {APP_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                            {a.status !== "Approved" && (
                              <button
                                onClick={() =>
                                  handleApplicationUpdate(a.leadId, {
                                    status: "Approved",
                                    reviewerNote: "Approved by Admin Underwriting.",
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 text-[11px] font-semibold cursor-pointer transition-colors"
                              >
                                Approve
                              </button>
                            )}
                            {a.status !== "Rejected" && (
                              <button
                                onClick={() =>
                                  handleApplicationUpdate(a.leadId, {
                                    status: "Rejected",
                                    reviewerNote: "Declined during verification review.",
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-[11px] font-semibold cursor-pointer transition-colors"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              onClick={() => setEditingApp(a)}
                              aria-label={`Edit application ${a.referenceNo}`}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#0066FF] hover:bg-[#F2F7FF] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteApplication(a.leadId)}
                              aria-label={`Delete application ${a.referenceNo}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredApps.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400">
                            No applications match the current filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 4: Support Queue */}
              {tab === "support" && (
                <div className="overflow-x-auto p-4 sm:p-5">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 pr-4">Ticket</th>
                        <th className="py-2.5 pr-4">Subject &amp; Customer Message</th>
                        <th className="py-2.5 pr-4">Admin Reply</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTickets.map((t) => (
                        <tr key={t.ticketId} className="align-top">
                          <td className="py-3.5 pr-4">
                            <p className="font-mono font-bold text-[#052F5F]">{t.ticketId}</p>
                            <p className="text-[11px] text-slate-500">{t.category}</p>
                            <p className="text-[10px] text-slate-400">{t.createdAt}</p>
                          </td>
                          <td className="py-3.5 pr-4 max-w-sm">
                            <p className="font-semibold text-[#1C1D1F]">{t.subject}</p>
                            <p className="text-[11px] text-slate-600 mt-0.5">{t.message}</p>
                          </td>
                          <td className="py-3.5 pr-4 max-w-xs text-[11px] text-slate-600">
                            {t.adminReply || "No reply sent yet"}
                          </td>
                          <td className="py-3.5 pr-4">
                            <select
                              aria-label={`Ticket status for ${t.ticketId}`}
                              value={t.status}
                              onChange={(e) =>
                                handleTicketUpdate(t.ticketId, {
                                  status: e.target.value as SupportTicket["status"],
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-[#FAFBFD]"
                            >
                              {TICKET_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 text-right whitespace-nowrap space-x-1.5">
                            {t.status !== "Resolved" && (
                              <button
                                onClick={() =>
                                  handleTicketUpdate(t.ticketId, {
                                    status: "Resolved",
                                    adminReply:
                                      t.adminReply ||
                                      "Resolved by CreditOps Support Team.",
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 text-[11px] font-semibold cursor-pointer transition-colors"
                              >
                                Resolve
                              </button>
                            )}
                            <button
                              onClick={() => setEditingTicket(t)}
                              aria-label={`Reply ticket ${t.ticketId}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F2F7FF] hover:bg-[#0066FF] hover:text-white text-[#0066FF] text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>Reply</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredTickets.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-400">
                            No support tickets match the current filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 5: Audit Log */}
              {tab === "audit" && (
                <div className="p-4 sm:p-5 space-y-2.5">
                  {filteredAudit.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-xs"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#F2F7FF] text-[#0066FF] flex items-center justify-center shrink-0">
                          <ClipboardList className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#052F5F]">{entry.action}</span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                              {entry.entityType} • {entry.entityId}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-0.5">{entry.summary}</p>
                        </div>
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <p className="font-semibold text-[#052F5F]">{entry.actor}</p>
                        <p>{entry.timestamp}</p>
                      </div>
                    </div>
                  ))}
                  {filteredAudit.length === 0 && (
                    <p className="py-10 text-center text-xs text-slate-400">
                      No audit entries match the current filters.
                    </p>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-[11px] text-slate-500">
        Credit Help Center • Internal Admin Operations Portal
      </footer>

      {/* Create Lead Modal */}
      {leadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setLeadModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-4">Add Customer Lead</h3>
            <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
              <input
                placeholder="Customer Full Name"
                value={leadForm.customerName}
                onChange={(e) => setLeadForm({ ...leadForm, customerName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="10-digit Mobile"
                  maxLength={10}
                  value={leadForm.mobileNo}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, mobileNo: e.target.value.replace(/\D/g, "") })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
                <input
                  placeholder="City"
                  value={leadForm.city}
                  onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <input
                placeholder="Product Interest (e.g. Personal Loan ₹5L)"
                value={leadForm.productInterest}
                onChange={(e) => setLeadForm({ ...leadForm, productInterest: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="CIBIL Score"
                  value={leadForm.cibilScore}
                  onChange={(e) => setLeadForm({ ...leadForm, cibilScore: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
                <input
                  placeholder="Assigned Advisor"
                  value={leadForm.assignedTo}
                  onChange={(e) => setLeadForm({ ...leadForm, assignedTo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Notes..."
                value={leadForm.notes}
                onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white font-semibold cursor-pointer"
              >
                Create Lead
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Lead Modal */}
      {editingLead && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setEditingLead(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-1">Edit Lead • {editingLead.id}</h3>
            <p className="text-xs text-slate-500 mb-4">{editingLead.customerName}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleLeadUpdate(editingLead.id, {
                  productInterest: editingLead.productInterest,
                  assignedTo: editingLead.assignedTo,
                  cibilScore: editingLead.cibilScore,
                  monthlyIncome: editingLead.monthlyIncome,
                  stage: editingLead.stage,
                  notes: editingLead.notes,
                });
                setEditingLead(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Product Interest</label>
                <input
                  value={editingLead.productInterest}
                  onChange={(e) =>
                    setEditingLead({ ...editingLead, productInterest: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Assigned Advisor</label>
                  <input
                    value={editingLead.assignedTo}
                    onChange={(e) =>
                      setEditingLead({ ...editingLead, assignedTo: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Stage</label>
                  <select
                    value={editingLead.stage}
                    onChange={(e) =>
                      setEditingLead({
                        ...editingLead,
                        stage: e.target.value as CustomerLead["stage"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {LEAD_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">CIBIL Score</label>
                  <input
                    type="number"
                    value={editingLead.cibilScore}
                    onChange={(e) =>
                      setEditingLead({ ...editingLead, cibilScore: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Monthly Income</label>
                  <input
                    type="number"
                    value={editingLead.monthlyIncome}
                    onChange={(e) =>
                      setEditingLead({
                        ...editingLead,
                        monthlyIncome: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Advisor Notes</label>
                <textarea
                  rows={2}
                  value={editingLead.notes}
                  onChange={(e) => setEditingLead({ ...editingLead, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#052F5F] text-white font-semibold cursor-pointer"
              >
                Save Lead Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Smart Offer Conversion Modal */}
      {convertingLead && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setConvertingLead(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F]">Convert Lead to Application</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              {convertingLead.customerName} • CIBIL {convertingLead.cibilScore} •{" "}
              {getLeadRecommendation(convertingLead).label}
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleLeadUpdate(convertingLead.id, {
                  action: "convert",
                  offerId: convertOfferId,
                  amountOrLimit: convertAmount,
                  reviewerNote: convertNote,
                });
                setConvertingLead(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">
                  Select Matched Bank Offer
                </label>
                <select
                  value={convertOfferId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setConvertOfferId(nextId);
                    const found = offers.find((o) => o.offerId === nextId);
                    if (found) setConvertAmount(found.maxLimitOrAmount);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {offers.map((o) => (
                    <option key={o.offerId} value={o.offerId}>
                      {o.bannerTitle} ({o.lenderName} • {o.maxLimitOrAmount})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">
                  Sanctioned / Proposed Amount
                </label>
                <input
                  value={convertAmount}
                  onChange={(e) => setConvertAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">
                  Underwriting Note
                </label>
                <textarea
                  rows={2}
                  value={convertNote}
                  onChange={(e) => setConvertNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white font-semibold cursor-pointer"
              >
                Confirm Conversion &amp; Create Application
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Fix Modal */}
      {fixModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setFixModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-4">Log ScoreFix Dispute</h3>
            <form onSubmit={handleCreateFix} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={fixForm.bureau}
                  onChange={(e) => setFixForm({ ...fixForm, bureau: e.target.value as BureauType })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="CIBIL">CIBIL</option>
                  <option value="EXPERIAN">EXPERIAN</option>
                  <option value="EQUIFAX">EQUIFAX</option>
                  <option value="HIGHMARK">HIGHMARK</option>
                </select>
                <select
                  value={fixForm.priority}
                  onChange={(e) =>
                    setFixForm({
                      ...fixForm,
                      priority: e.target.value as DisputeFixItem["priority"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>
              <input
                placeholder="Customer Name"
                value={fixForm.customerName}
                onChange={(e) => setFixForm({ ...fixForm, customerName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
              <input
                placeholder="Account / Tradeline (e.g. ICICI Credit Card ••1290)"
                value={fixForm.account}
                onChange={(e) => setFixForm({ ...fixForm, account: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
              <textarea
                rows={2}
                placeholder="Discrepancy / Fix description"
                value={fixForm.issue}
                onChange={(e) => setFixForm({ ...fixForm, issue: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
              <input
                placeholder="Admin Note"
                value={fixForm.adminNote}
                onChange={(e) => setFixForm({ ...fixForm, adminNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white font-semibold cursor-pointer"
              >
                Save ScoreFix Entry
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Fix Modal */}
      {editingFix && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setEditingFix(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-1">
              Edit ScoreFix • {editingFix.id}
            </h3>
            <p className="text-xs text-slate-500 mb-4">{editingFix.account}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleFixUpdate(editingFix.id, {
                  bureau: editingFix.bureau,
                  priority: editingFix.priority,
                  status: editingFix.status,
                  adminNote: editingFix.adminNote,
                });
                setEditingFix(null);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Bureau</label>
                  <select
                    value={editingFix.bureau}
                    onChange={(e) =>
                      setEditingFix({ ...editingFix, bureau: e.target.value as BureauType })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="CIBIL">CIBIL</option>
                    <option value="EXPERIAN">EXPERIAN</option>
                    <option value="EQUIFAX">EQUIFAX</option>
                    <option value="HIGHMARK">HIGHMARK</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Priority</label>
                  <select
                    value={editingFix.priority}
                    onChange={(e) =>
                      setEditingFix({
                        ...editingFix,
                        priority: e.target.value as DisputeFixItem["priority"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Status</label>
                <select
                  value={editingFix.status}
                  onChange={(e) =>
                    setEditingFix({
                      ...editingFix,
                      status: e.target.value as DisputeFixItem["status"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {FIX_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Admin Note</label>
                <textarea
                  rows={3}
                  value={editingFix.adminNote}
                  onChange={(e) => setEditingFix({ ...editingFix, adminNote: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#052F5F] text-white font-semibold cursor-pointer"
              >
                Save ScoreFix Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Application Modal */}
      {appModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setAppModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-4">Create Application</h3>
            <form onSubmit={handleCreateApplication} className="space-y-3 text-xs">
              <input
                placeholder="Product / Offer Name"
                value={appForm.bannerTitle}
                onChange={(e) => setAppForm({ ...appForm, bannerTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Lender Name"
                  value={appForm.lenderName}
                  onChange={(e) => setAppForm({ ...appForm, lenderName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
                <input
                  placeholder="Amount / Limit"
                  value={appForm.amountOrLimit}
                  onChange={(e) => setAppForm({ ...appForm, amountOrLimit: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
              </div>
              <textarea
                rows={2}
                placeholder="Reviewer Note..."
                value={appForm.reviewerNote}
                onChange={(e) => setAppForm({ ...appForm, reviewerNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white font-semibold cursor-pointer"
              >
                Create Application
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Application Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setEditingApp(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-1">
              Edit Application • {editingApp.referenceNo}
            </h3>
            <p className="text-xs text-slate-500 mb-4">{editingApp.bannerTitle}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleApplicationUpdate(editingApp.leadId, {
                  status: editingApp.status,
                  amountOrLimit: editingApp.amountOrLimit,
                  reviewerNote: editingApp.reviewerNote,
                });
                setEditingApp(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Amount / Limit</label>
                <input
                  value={editingApp.amountOrLimit}
                  onChange={(e) =>
                    setEditingApp({ ...editingApp, amountOrLimit: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Status</label>
                <select
                  value={editingApp.status}
                  onChange={(e) =>
                    setEditingApp({
                      ...editingApp,
                      status: e.target.value as LeadApplication["status"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {APP_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Reviewer Note</label>
                <textarea
                  rows={3}
                  value={editingApp.reviewerNote ?? ""}
                  onChange={(e) =>
                    setEditingApp({ ...editingApp, reviewerNote: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#052F5F] text-white font-semibold cursor-pointer"
              >
                Save Application Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reply / Edit Ticket Modal */}
      {editingTicket && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setEditingTicket(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F] mb-1">
              Support Ticket • {editingTicket.ticketId}
            </h3>
            <p className="text-xs text-slate-500 mb-4">{editingTicket.subject}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await handleTicketUpdate(editingTicket.ticketId, {
                  status: editingTicket.status,
                  adminReply: editingTicket.adminReply ?? "",
                });
                setEditingTicket(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Status</label>
                <select
                  value={editingTicket.status}
                  onChange={(e) =>
                    setEditingTicket({
                      ...editingTicket,
                      status: e.target.value as SupportTicket["status"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Admin Reply</label>
                <textarea
                  rows={3}
                  value={editingTicket.adminReply ?? ""}
                  onChange={(e) =>
                    setEditingTicket({ ...editingTicket, adminReply: e.target.value })
                  }
                  placeholder="Write response to customer..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#052F5F] text-white font-semibold cursor-pointer"
              >
                Send Reply &amp; Update Ticket
              </button>
            </form>
          </div>
        </div>
      )}
      <AdminMfaModal open={mfaModalOpen} onClose={() => setMfaModalOpen(false)} />
    </div>
  );
}
