"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Navigation as NavIcon,
  PanelLeft,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
  X,
} from "lucide-react";
import AdminMfaModal from "@/components/AdminMfaModal";
import {
  CustomersModule,
  EnquiriesModule,
  ProductsAndBanksModule,
  ServicesModule,
} from "@/components/admin/AdminOperationsModules";
import {
  BannersAndMediaModule,
  BlogsFaqsNavModule,
  HomepageCmsModule,
  PagesModule,
} from "@/components/admin/AdminContentModules";
import {
  SettingsAuditSeoModule,
  SupportModule,
} from "@/components/admin/AdminSystemModules";
import {
  RolesPermissionsModule,
  StaffManagementModule,
} from "@/components/admin/AdminRbacModules";
import type { AdminModuleTab, AdminOverviewData } from "@/components/admin/admin-types";

interface NavItem {
  id: AdminModuleTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  superOnly?: boolean;
  requiredPermissions?: string[];
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    group: "Overview",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        description: "Track inbound enquiries, follow-ups, conversions, and website status.",
        icon: LayoutDashboard,
        requiredPermissions: ["dashboard.view"],
      },
    ],
  },
  {
    group: "Business",
    items: [
      {
        id: "enquiries",
        label: "Enquiries",
        description: "Search, filter, assign, and update customer callback enquiries.",
        icon: ClipboardList,
        requiredPermissions: ["enquiries.view"],
      },
      {
        id: "customers",
        label: "Customers",
        description: "View registered and enquiring customers with email verification status.",
        icon: Users,
        requiredPermissions: ["customers.view"],
      },
      {
        id: "services",
        label: "Services",
        description: "Manage service pages, eligibility disclosures, and publication status.",
        icon: Briefcase,
        requiredPermissions: ["services.create", "services.edit", "services.publish"],
      },
      {
        id: "products",
        label: "Products",
        description: "Maintain verified informational loan and credit card listings.",
        icon: CreditCard,
        requiredPermissions: ["products.view", "products.create", "products.edit", "products.publish"],
      },
      {
        id: "banks",
        label: "Banks",
        description: "Manage bank, NBFC, and card issuer directory records.",
        icon: Building2,
        requiredPermissions: ["banks.view", "banks.create", "banks.edit", "banks.publish"],
      },
    ],
  },
  {
    group: "Website CMS",
    items: [
      {
        id: "homepage",
        label: "Homepage",
        description: "Edit homepage copy, section order, visibility, drafts, and revisions.",
        icon: PanelLeft,
        requiredPermissions: ["homepage.edit", "homepage.publish", "homepage.rollback"],
      },
      {
        id: "pages",
        label: "Pages",
        description: "Edit About Us, Contact, Privacy Policy, Terms, Disclaimer, and custom pages.",
        icon: FileText,
        requiredPermissions: ["pages.edit", "pages.publish"],
      },
      {
        id: "banners",
        label: "Banners",
        description: "Manage promotional carousel banners for desktop and mobile.",
        icon: Layers,
        requiredPermissions: ["banners.edit", "banners.publish"],
      },
      {
        id: "navigation",
        label: "Navigation",
        description: "Configure header menus, dropdowns, and mobile navigation links.",
        icon: NavIcon,
        requiredPermissions: ["navigation.edit"],
      },
      {
        id: "media",
        label: "Media",
        description: "Upload validated images and manage media library references.",
        icon: ImageIcon,
        requiredPermissions: ["media.upload", "media.delete"],
      },
      {
        id: "blogs",
        label: "Blogs",
        description: "Write, edit, review, and publish financial education articles.",
        icon: FileText,
        requiredPermissions: ["blogs.create", "blogs.edit", "blogs.publish"],
      },
      {
        id: "faqs",
        label: "FAQs",
        description: "Manage frequently asked questions across categories and services.",
        icon: HelpCircle,
        requiredPermissions: ["faqs.edit", "faqs.publish"],
      },
      {
        id: "seo",
        label: "SEO",
        description: "Inspect meta titles, indexing controls, sitemap.xml, and robots.txt.",
        icon: Globe,
        requiredPermissions: ["seo.edit", "seo.publish"],
      },
    ],
  },
  {
    group: "Administration",
    items: [
      {
        id: "support",
        label: "Support",
        description: "Review and respond to customer portal support requests.",
        icon: MessageSquare,
        requiredPermissions: ["support.view"],
      },
      {
        id: "staff",
        label: "Staff",
        description: "Manage administrator and staff accounts, roles, and active status.",
        icon: ShieldCheck,
        requiredPermissions: ["staff.view", "staff.manage"],
      },
      {
        id: "roles",
        label: "Roles & Permissions",
        description: "Configure system and custom roles, module permissions, and data scopes.",
        icon: ShieldCheck,
        superOnly: true,
        requiredPermissions: ["roles.manage"],
      },
      {
        id: "audit",
        label: "Audit Logs",
        description: "Inspect authentication, CMS, and administrative activity history.",
        icon: Activity,
        superOnly: true,
        requiredPermissions: ["audit.view"],
      },
      {
        id: "settings",
        label: "Settings",
        description: "Configure website branding, helpline numbers, address, and copyright.",
        icon: Settings,
        superOnly: true,
        requiredPermissions: ["settings.manage"],
      },
    ],
  },
];

const VALID_TABS = new Set<AdminModuleTab>(
  SIDEBAR_GROUPS.flatMap((g) => g.items.map((i) => i.id))
);

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [roleError, setRoleError] = useState(false);
  const [data, setData] = useState<AdminOverviewData | null>(null);

  const [tab, setTab] = useState<AdminModuleTab>("dashboard");
  const [dateWindow, setDateWindow] = useState<"all" | "30d" | "7d">("30d");
  const [snapshotNowMs, setSnapshotNowMs] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState("");
  const [mfaModalOpen, setMfaModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 3500);
  };

  const selectTab = (next: AdminModuleTab) => {
    setTab(next);
    setMobileNavOpen(false);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const fetchOverview = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/overview");
      const json = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        setRoleError(false);
        return;
      }
      if (res.status === 403) {
        setAuthenticated(true);
        setRoleError(true);
        return;
      }
      if (res.ok && json?.status) {
        setAuthenticated(true);
        setRoleError(false);
        setData(json.response);
        setSnapshotNowMs(Date.now());
      }
    } finally {
      setSyncing(false);
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const urlTab =
      typeof window !== "undefined"
        ? (new URLSearchParams(window.location.search).get("tab") as AdminModuleTab | null)
        : null;

    fetch("/api/admin/overview")
      .then(async (res) => ({ status: res.status, ok: res.ok, json: await res.json().catch(() => null) }))
      .then(({ status, ok, json }) => {
        if (!active) return;
        if (urlTab && VALID_TABS.has(urlTab)) {
          setTab(urlTab);
        }
        if (status === 401) {
          setAuthenticated(false);
          setRoleError(false);
        } else if (status === 403) {
          setAuthenticated(true);
          setRoleError(true);
        } else if (ok && json?.status) {
          setAuthenticated(true);
          setRoleError(false);
          setData(json.response);
          setSnapshotNowMs(Date.now());
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const activeMeta =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((i) => i.id === tab) ??
    SIDEBAR_GROUPS[0].items[0];

  // Real date-windowed dashboard computations from database records
  const dashboardStats = useMemo(() => {
    if (!data) return null;
    const nowMs = snapshotNowMs;
    const cutoffMs =
      dateWindow === "7d"
        ? nowMs - 7 * 86_400_000
        : dateWindow === "30d"
          ? nowMs - 30 * 86_400_000
          : 0;

    const scoped = data.enquiries.filter((e) => {
      if (!cutoffMs || !e.createdAtIso) return true;
      return new Date(e.createdAtIso).getTime() >= cutoffMs;
    });

    const total = scoped.length;
    const newCount = scoped.filter((e) => e.status === "New").length;
    const followUpCount = scoped.filter((e) => e.status === "Follow-up" || e.status === "Contacted" || e.status === "Interested").length;
    const convertedCount = scoped.filter((e) => e.status === "Converted").length;
    const conversionRate = total > 0 ? Math.round((convertedCount / total) * 100) : 0;

    const todayIso = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date(nowMs));
    const dueToday = scoped.filter(
      (e) => e.followUpDate === todayIso && e.status !== "Closed" && e.status !== "Converted"
    );

    const byServiceMap: Record<string, number> = {};
    const bySourceMap: Record<string, number> = {};
    const weekBuckets = [
      { label: "Week 1", count: 0 },
      { label: "Week 2", count: 0 },
      { label: "Week 3", count: 0 },
      { label: "Week 4", count: 0 },
    ];

    for (const e of scoped) {
      const srv = e.interestedService || "General";
      byServiceMap[srv] = (byServiceMap[srv] ?? 0) + 1;
      const src = e.source || "Website";
      bySourceMap[src] = (bySourceMap[src] ?? 0) + 1;

      if (e.createdAtIso) {
        const ageDays = Math.floor((nowMs - new Date(e.createdAtIso).getTime()) / 86_400_000);
        if (ageDays <= 6) weekBuckets[3].count++;
        else if (ageDays <= 13) weekBuckets[2].count++;
        else if (ageDays <= 20) weekBuckets[1].count++;
        else if (ageDays <= 29) weekBuckets[0].count++;
      }
    }

    const maxWeek = Math.max(1, ...weekBuckets.map((w) => w.count));

    return {
      total,
      newCount,
      followUpCount,
      convertedCount,
      conversionRate,
      dueToday,
      byService: Object.entries(byServiceMap)
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count),
      bySource: Object.entries(bySourceMap)
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count),
      weekBuckets,
      maxWeek,
      recent: scoped.slice(0, 5),
    };
  }, [data, dateWindow, snapshotNowMs]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0968D5] pb-spin" />
        <p className="text-sm text-[#525B6C] mt-3">Checking admin session...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-900/[0.08] p-8 text-center shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-[#F5F7FA] border border-slate-200 text-[#4B5565] flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-medium text-[#111827]">Admin sign in required</h1>
          <p className="text-sm text-[#4B5565] mt-2 mb-6">
            Sign in on the dedicated Admin Login page to access CHC operations and website management.
          </p>
          <Link
            href="/admin/login"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-sm font-medium"
          >
            Go to admin login →
          </Link>
        </div>
      </div>
    );
  }

  if (roleError || !data) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 p-8 text-center">
          <ShieldAlert className="w-8 h-8 text-red-600 mx-auto mb-3" />
          <h1 className="text-lg font-medium text-[#111827]">Admin role required</h1>
          <p className="text-sm text-[#4B5565] mt-2 mb-5">
            Only authorized Admin or Staff accounts can access this workspace.
          </p>
          <Link href="/admin/login" className="px-4 py-2 rounded-lg bg-[#111827] text-white text-sm font-medium">
            Admin Sign In
          </Link>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="bg-white rounded p-0.5 shrink-0">
            <Image src="/credit-help-center-logo.jpg" alt="CHC" width={28} height={28} className="w-7 h-7 rounded object-contain" />
          </div>
          {!sidebarCollapsed && (
            <div className="truncate">
              <div className="text-sm font-medium text-white truncate">CHC Admin</div>
              <div className="text-[11px] font-mono text-[#A3A9B8]">
                {data.admin.primaryRoleCode || data.admin.staffRole}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label="Toggle sidebar"
          className="hidden lg:inline-flex p-1.5 rounded hover:bg-white/10 text-[#A3A9B8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0968D5]"
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {SIDEBAR_GROUPS.map((grp) => {
          const perms = data.admin.permissions ?? [];
          const isSuper = Boolean(data.admin.isSuperAdmin) || data.admin.staffRole === "SUPER_ADMIN";
          const items = grp.items.filter((i) => {
            if (isSuper) return true;
            if (i.superOnly) return false;
            if (!i.requiredPermissions || i.requiredPermissions.length === 0) return true;
            return i.requiredPermissions.some((p) => perms.includes(p));
          });
          if (items.length === 0) return null;
          return (
            <div key={grp.group}>
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-xs font-medium text-[#8B93A7]">
                  {grp.group}
                </div>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = tab === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => selectTab(item.id)}
                      title={item.label}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                        isActive
                          ? "bg-[#0968D5] text-white shadow-sm"
                          : "bg-transparent text-[#A3A9B8] hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/[0.08] text-[13px] space-y-1">
        <Link
          href="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#A3A9B8] hover:bg-white/[0.06] hover:text-white"
        >
          <Globe className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>View Public Site</span>}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="min-h-screen flex bg-[#F5F7FA] dark:bg-[#0B0D14] text-[#111827] dark:text-[#EEF0F5] text-sm">
        <aside
          className={`hidden lg:block shrink-0 bg-[#11141C] border-r border-white/[0.08] transition-[width] duration-200 ${
            sidebarCollapsed ? "w-16" : "w-60"
          }`}
        >
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-64 bg-[#11141C] h-full shadow-2xl relative">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="absolute top-3 right-3 p-1.5 text-white cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </div>
            <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#11141C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <nav aria-label="Breadcrumb" className="text-[13px] flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectTab("dashboard")}
                  className="text-[#525B6C] hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  CHC Admin
                </button>
                <span className="text-[#9CA3AF]">/</span>
                <span className="font-medium text-[#111827] dark:text-white">{activeMeta.label}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setMfaModalOpen(true)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border cursor-pointer ${
                  data.admin.mfaEnabled
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
                    : "border-amber-300 bg-amber-50 text-amber-800"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {data.admin.mfaEnabled ? "MFA Active" : "Enroll MFA"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                aria-label="Toggle dark mode"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={fetchOverview}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "pb-spin" : ""}`} />
                <span className="hidden sm:inline">Sync</span>
              </button>
              <span className="hidden md:inline text-[13px] text-[#525B6C] pl-1">{data.admin.displayName}</span>
            </div>
          </header>

          {!data.admin.mfaEnabled && (
            <div className="mx-4 sm:mx-6 mt-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                <strong>Security Policy:</strong> Authenticator TOTP MFA is mandatory before accessing administrative modules.
              </span>
              <button
                type="button"
                onClick={() => setMfaModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-amber-900 text-white font-medium cursor-pointer"
              >
                Enroll TOTP MFA
              </button>
            </div>
          )}

          {toast && (
            <div className="fixed bottom-5 right-5 z-50 bg-[#11141C] text-white text-xs px-4 py-2.5 rounded-xl shadow-lg border border-white/10">
              {toast}
            </div>
          )}

          <main className="p-4 sm:p-6 flex-1 max-w-[1400px] w-full mx-auto space-y-6">
            {/* Consistent Module Heading */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-[26px] font-medium tracking-[-0.02em] text-[#111827] dark:text-white">
                  {activeMeta.label}
                </h1>
                <p className="text-[13px] text-[#525B6C] dark:text-[#A3A9B8] mt-0.5">
                  {activeMeta.description}
                </p>
              </div>
              {tab === "dashboard" && (
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141C] p-0.5 text-xs">
                  {(
                    [
                      ["7d", "Last 7 days"],
                      ["30d", "Last 30 days"],
                      ["all", "All time"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setDateWindow(val)}
                      className={`px-3 py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                        dateWindow === val
                          ? "bg-[#111827] text-white dark:bg-[#0968D5]"
                          : "text-[#525B6C] hover:text-[#111827] dark:hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!data.admin.mfaEnabled ? (
              <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 max-w-xl">
                <h2 className="text-base font-medium text-[#111827] dark:text-white">
                  MFA enrollment required
                </h2>
                <p className="text-xs text-[#525B6C] dark:text-[#A3A9B8] mt-1.5 leading-relaxed">
                  Your administrator account does not have Authenticator TOTP MFA enabled yet. Enroll an authenticator app and save your recovery codes to unlock Enquiries, Services, Homepage CMS, and all administrative modules.
                </p>
                <button
                  type="button"
                  onClick={() => setMfaModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer transition-colors"
                >
                  Enroll TOTP MFA
                </button>
              </div>
            ) : !(
                Boolean(data.admin.isSuperAdmin) ||
                data.admin.staffRole === "SUPER_ADMIN" ||
                (!activeMeta.superOnly &&
                  (!activeMeta.requiredPermissions ||
                    activeMeta.requiredPermissions.some((p) =>
                      (data.admin.permissions ?? []).includes(p)
                    )))
              ) ? (
              <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 max-w-xl">
                <h2 className="text-base font-medium text-[#111827] dark:text-white">
                  Access denied (403)
                </h2>
                <p className="text-xs text-[#525B6C] dark:text-[#A3A9B8] mt-1.5 leading-relaxed">
                  Your account role ({data.admin.primaryRoleCode || data.admin.staffRole}) does not have permission to access {activeMeta.label}.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("dashboard")}
                  className="mt-4 inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium cursor-pointer transition-colors"
                >
                  Return to Dashboard
                </button>
              </div>
            ) : (
              <>
            {tab === "dashboard" && dashboardStats && (() => {
              const roleCode = data.admin.primaryRoleCode || data.admin.staffRole;
              const perms = data.admin.permissions ?? [];
              const has = (p: string) => Boolean(data.admin.isSuperAdmin) || perms.includes(p);
              const showEnquiryView = has("enquiries.view") && data.admin.enquiryScope !== "NONE";
              const showSupportView = has("support.view") && data.admin.supportScope !== "NONE";
              const showCmsView = has("blogs.create") || has("blogs.edit") || has("blogs.publish") || has("services.edit") || has("homepage.edit");

              if (!showEnquiryView && showCmsView) {
                // Website Manager & Content Executive role-specific dashboard (zero customer PII)
                return (
                  <div className="space-y-6">
                    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Published Services</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums">{data.metrics.activeServices}</div>
                        <div className="text-xs text-[#525B6C] mt-1">of {data.metrics.totalServices} total</div>
                      </div>
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Published Blogs</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums text-[#15803D]">{data.metrics.publishedBlogs}</div>
                        <div className="text-xs text-[#525B6C] mt-1">Live articles</div>
                      </div>
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Pending Review</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums text-[#0968D5]">{data.metrics.pendingReviewBlogs ?? 0}</div>
                        <div className="text-xs text-[#525B6C] mt-1">Awaiting approval</div>
                      </div>
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Draft Articles</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums text-amber-600">{data.metrics.draftBlogs ?? 0}</div>
                        <div className="text-xs text-[#525B6C] mt-1">In progress</div>
                      </div>
                    </section>
                    <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-3">
                      <h2 className="text-base font-medium">
                        {roleCode === "WEBSITE_MANAGER" ? "Content Approval Queue & Quick Actions" : "My Content Drafts & Quick Actions"}
                      </h2>
                      <div className="grid sm:grid-cols-4 gap-2 text-xs">
                        {has("blogs.create") && (
                          <button onClick={() => selectTab("blogs")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                            Manage Blogs
                          </button>
                        )}
                        {has("homepage.edit") && (
                          <button onClick={() => selectTab("homepage")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                            Edit Homepage
                          </button>
                        )}
                        {has("banners.edit") && (
                          <button onClick={() => selectTab("banners")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                            Manage Banners
                          </button>
                        )}
                        {has("media.upload") && (
                          <button onClick={() => selectTab("media")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                            Media Library
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              if (!showEnquiryView && showSupportView) {
                // Support Executive role-specific dashboard
                const resolvedCount = data.tickets.filter((t) => t.status === "Resolved").length;
                return (
                  <div className="space-y-6">
                    <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Assigned Tickets</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums">{data.tickets.length}</div>
                      </div>
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Pending Responses</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums text-[#0968D5]">{data.metrics.openTickets}</div>
                      </div>
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                        <div className="text-[13px] text-[#525B6C]">Resolved Tickets</div>
                        <div className="text-3xl font-medium mt-1 tabular-nums text-[#15803D]">{resolvedCount}</div>
                      </div>
                    </section>
                    <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-medium">Assigned Support Queue</h2>
                        <button onClick={() => selectTab("support")} className="text-xs text-[#0968D5] font-medium cursor-pointer">
                          Open Support →
                        </button>
                      </div>
                      {data.tickets.length === 0 ? (
                        <p className="text-xs text-[#525B6C]">No tickets assigned to your account.</p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
                          {data.tickets.slice(0, 6).map((t) => (
                            <div key={t.ticketId} className="py-2 flex items-center justify-between">
                              <span><strong>{t.ticketId}</strong> · {t.subject}</span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10">{t.status}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              return (
              <div className="space-y-6">
                {/* Primary Business Metrics (4 prioritized cards) */}
                <section aria-label="Primary business metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-[13px] text-[#525B6C]">Total Enquiries</div>
                    <div className="text-3xl font-medium mt-1 tabular-nums">{dashboardStats.total}</div>
                    <div className="text-xs text-[#525B6C] mt-1">All submitted callbacks</div>
                  </div>
                  <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-[13px] text-[#525B6C]">New Enquiries</div>
                    <div className="text-3xl font-medium mt-1 tabular-nums text-[#0968D5]">{dashboardStats.newCount}</div>
                    <div className="text-xs text-[#525B6C] mt-1">Awaiting initial contact</div>
                  </div>
                  <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-[13px] text-[#525B6C]">Pending Follow-ups</div>
                    <div className="text-3xl font-medium mt-1 tabular-nums text-amber-600">{dashboardStats.followUpCount}</div>
                    <div className="text-xs text-[#525B6C] mt-1">
                      {dashboardStats.dueToday.length} scheduled for today
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-[13px] text-[#525B6C]">Converted Enquiries</div>
                    <div className="text-3xl font-medium mt-1 tabular-nums text-[#15803D]">{dashboardStats.convertedCount}</div>
                    <div className="text-xs text-[#525B6C] mt-1">
                      {dashboardStats.conversionRate}% conversion rate
                    </div>
                  </div>
                </section>

                {/* Enquiry Performance + Breakdown */}
                <div className="grid lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-7 bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-medium">Weekly Enquiry Activity</h2>
                      <span className="text-xs text-[#525B6C]">Last 4 weeks</span>
                    </div>
                    {dashboardStats.total === 0 ? (
                      <p className="text-xs text-[#525B6C] py-6 text-center">
                        No enquiry activity recorded in this period yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-4 gap-3 items-end h-28 pt-2">
                        {dashboardStats.weekBuckets.map((wk) => {
                          const pct =
                            wk.count === 0
                              ? 0
                              : Math.max(12, Math.round((wk.count / dashboardStats.maxWeek) * 100));
                          return (
                            <div key={wk.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                              <span className="text-xs font-mono text-[#525B6C]">{wk.count}</span>
                              {wk.count === 0 ? (
                                <div className="w-full max-w-[44px] h-[2px] rounded bg-slate-200 dark:bg-white/10" />
                              ) : (
                                <div className="w-full max-w-[44px] rounded-t-md bg-[#0968D5]/85" style={{ height: `${pct}%` }} />
                              )}
                              <span className="text-[11px] text-[#525B6C]">{wk.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-3 border-t border-slate-100 dark:border-white/10">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-medium">Recent Enquiries</h3>
                        <button onClick={() => selectTab("enquiries")} className="text-xs text-[#0968D5] font-medium cursor-pointer">
                          View all →
                        </button>
                      </div>
                      {dashboardStats.recent.length === 0 ? (
                        <p className="text-xs text-[#525B6C]">No enquiries yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-white/5 text-[13px]">
                          {dashboardStats.recent.map((e) => (
                            <div key={e.id} className="py-2 flex items-center justify-between gap-2">
                              <div>
                                <span className="font-medium">{e.fullName}</span> ·{" "}
                                <span className="text-[#525B6C]">{e.interestedService}</span>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#0968D5] text-xs font-medium">
                                {e.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-5">
                    <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2.5">
                      <h2 className="text-base font-medium">Enquiries by Service</h2>
                      {dashboardStats.byService.length === 0 ? (
                        <p className="text-xs text-[#525B6C]">No service breakdown yet.</p>
                      ) : (
                        dashboardStats.byService.slice(0, 5).map((row) => (
                          <div key={row.label} className="flex justify-between text-[13px] py-1 border-b border-slate-100 dark:border-white/5 last:border-0">
                            <span>{row.label}</span>
                            <span className="font-mono font-medium">{row.count}</span>
                          </div>
                        ))
                      )}
                    </div>

                    {(has("services.edit") || has("blogs.create") || has("banners.edit") || has("homepage.edit")) ? (
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2.5">
                        <h2 className="text-base font-medium">Website Overview &amp; Quick Actions</h2>
                        <div className="grid grid-cols-3 gap-2 text-center text-xs py-1">
                          <div className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#1A1E28]">
                            <div className="text-lg font-medium">{data.metrics.activeServices}</div>
                            <div className="text-[#525B6C]">Services</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#1A1E28]">
                            <div className="text-lg font-medium">{data.metrics.activeProducts}</div>
                            <div className="text-[#525B6C]">Products</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#1A1E28]">
                            <div className="text-lg font-medium">{data.metrics.publishedPages}</div>
                            <div className="text-[#525B6C]">Pages</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#1A1E28]">
                            <div className="text-lg font-medium">{data.metrics.publishedBlogs}</div>
                            <div className="text-[#525B6C]">Blogs</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#1A1E28]">
                            <div className="text-lg font-medium">{data.banners.filter((b) => b.active).length}</div>
                            <div className="text-[#525B6C]">Banners</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-[#F5F7FA] dark:bg-[#1A1E28]">
                            <div className="text-lg font-medium">{data.metrics.openTickets}</div>
                            <div className="text-[#525B6C]">Support</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                          {has("enquiries.view") && (
                            <button onClick={() => selectTab("enquiries")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              Manage Enquiries
                            </button>
                          )}
                          {has("homepage.edit") && (
                            <button onClick={() => selectTab("homepage")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              Edit Homepage
                            </button>
                          )}
                          {has("banners.edit") && (
                            <button onClick={() => selectTab("banners")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              Upload Banner
                            </button>
                          )}
                          {has("blogs.create") && (
                            <button onClick={() => selectTab("blogs")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              Write Article
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2.5">
                        <h2 className="text-base font-medium">Quick Actions</h2>
                        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                          {has("enquiries.view") && (
                            <button onClick={() => selectTab("enquiries")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              Manage Enquiries
                            </button>
                          )}
                          {has("customers.view") && (
                            <button onClick={() => selectTab("customers")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              View Customers
                            </button>
                          )}
                          {has("support.view") && (
                            <button onClick={() => selectTab("support")} className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                              Support Queue
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              );
            })()}

            {tab === "enquiries" && (
              <EnquiriesModule enquiries={data.enquiries} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "customers" && (
              <CustomersModule customers={data.customers} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "services" && (
              <ServicesModule services={data.services} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {(tab === "products" || tab === "banks") && (
              <ProductsAndBanksModule mode={tab} data={data} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "homepage" && (
              <HomepageCmsModule data={data} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "pages" && (
              <PagesModule pages={data.pages} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {(tab === "banners" || tab === "media") && (
              <BannersAndMediaModule mode={tab} banners={data.banners} media={data.media} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {(tab === "blogs" || tab === "faqs" || tab === "navigation") && (
              <BlogsFaqsNavModule mode={tab} data={data} staffRole={data.admin.staffRole} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "support" && (
              <SupportModule tickets={data.tickets} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "staff" && (
              <StaffManagementModule data={data} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {tab === "roles" && (
              <RolesPermissionsModule data={data} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {(tab === "audit" || tab === "settings" || tab === "seo") && (
              <SettingsAuditSeoModule mode={tab} data={data} onRefresh={fetchOverview} onToast={showToast} />
            )}
              </>
            )}
          </main>
        </div>
      </div>

      <AdminMfaModal
        open={mfaModalOpen}
        onClose={() => {
          setMfaModalOpen(false);
          fetchOverview();
        }}
      />
    </div>
  );
}
