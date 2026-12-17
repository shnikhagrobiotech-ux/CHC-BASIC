"use client";

import React, { useEffect, useState } from "react";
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
  StaffModule,
  SupportModule,
} from "@/components/admin/AdminSystemModules";
import type { AdminModuleTab, AdminOverviewData } from "@/components/admin/admin-types";

interface NavGroup {
  group: string;
  items: { id: AdminModuleTab; label: string; icon: React.ComponentType<{ className?: string }>; superOnly?: boolean }[];
}

const SIDEBAR_GROUPS: NavGroup[] = [
  {
    group: "Overview",
    items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    group: "Business",
    items: [
      { id: "enquiries", label: "Enquiries", icon: ClipboardList },
      { id: "customers", label: "Customers", icon: Users },
      { id: "services", label: "Services", icon: Briefcase },
      { id: "products", label: "Products", icon: CreditCard },
      { id: "banks", label: "Banks", icon: Building2 },
    ],
  },
  {
    group: "Website CMS",
    items: [
      { id: "homepage", label: "Homepage", icon: PanelLeft },
      { id: "pages", label: "Pages", icon: FileText },
      { id: "banners", label: "Banners", icon: Layers },
      { id: "navigation", label: "Navigation", icon: NavIcon },
      { id: "media", label: "Media", icon: ImageIcon },
      { id: "blogs", label: "Blogs", icon: FileText },
      { id: "faqs", label: "FAQs", icon: HelpCircle },
      { id: "seo", label: "SEO", icon: Globe },
    ],
  },
  {
    group: "Administration",
    items: [
      { id: "support", label: "Support", icon: MessageSquare },
      { id: "staff", label: "Staff", icon: ShieldCheck, superOnly: true },
      { id: "audit", label: "Audit Logs", icon: Activity, superOnly: true },
      { id: "settings", label: "Settings", icon: Settings, superOnly: true },
    ],
  },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [roleError, setRoleError] = useState(false);
  const [data, setData] = useState<AdminOverviewData | null>(null);

  const [tab, setTab] = useState<AdminModuleTab>("dashboard");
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
      }
    } finally {
      setSyncing(false);
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then(async (res) => ({ status: res.status, ok: res.ok, json: await res.json().catch(() => null) }))
      .then(({ status, ok, json }) => {
        if (!active) return;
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

  const activeTitle =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((i) => i.id === tab)?.label ?? "Dashboard";

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0968D5] pb-spin" />
        <p className="text-xs text-[#525B6C] mt-3">Checking admin session...</p>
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
          <p className="text-xs text-[#4B5565] mt-2 mb-6">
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
          <p className="text-xs text-[#4B5565] mt-2 mb-5">
            Only authorized Admin or Staff accounts can access this workspace.
          </p>
          <Link href="/admin/login" className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-medium">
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
              <div className="text-[10px] font-mono text-[#A3A9B8]">{data.admin.staffRole}</div>
            </div>
          )}
        </div>
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label="Toggle sidebar"
          className="hidden lg:inline-flex p-1 rounded hover:bg-white/10 text-[#A3A9B8] cursor-pointer"
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {SIDEBAR_GROUPS.map((grp) => {
          const items = grp.items.filter(
            (i) => !i.superOnly || data.admin.staffRole === "SUPER_ADMIN"
          );
          if (items.length === 0) return null;
          return (
            <div key={grp.group}>
              {!sidebarCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] uppercase tracking-wider font-mono text-[#6B7280]">
                  {grp.group}
                </div>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      title={item.label}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0968D5] text-white"
                          : "text-[#A3A9B8] hover:bg-white/[0.06] hover:text-white"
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

      <div className="p-3 border-t border-white/[0.08] text-xs space-y-1.5">
        <Link
          href="/"
          className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#A3A9B8] hover:bg-white/[0.06] hover:text-white"
        >
          <Globe className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>View Public Site</span>}
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="min-h-screen flex bg-[#F5F7FA] dark:bg-[#0B0D14] text-[#111827] dark:text-[#EEF0F5]">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:block shrink-0 bg-[#11141C] border-r border-white/[0.08] transition-all duration-200 ${
            sidebarCollapsed ? "w-16" : "w-60"
          }`}
        >
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-64 bg-[#11141C] h-full shadow-2xl relative">
              <button
                onClick={() => setMobileNavOpen(false)}
                className="absolute top-3 right-3 p-1.5 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {sidebarContent}
            </div>
            <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Sticky Top Bar */}
          <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#11141C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="text-xs flex items-center gap-1.5">
                <span className="text-[#525B6C]">CHC Admin</span>
                <span className="text-[#9CA3AF]">/</span>
                <span className="font-medium text-[#111827] dark:text-white">{activeTitle}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => setMfaModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer ${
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
                onClick={() => setDarkMode(!darkMode)}
                aria-label="Toggle dark mode"
                className="p-2 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={fetchOverview}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "pb-spin" : ""}`} />
                <span className="hidden sm:inline">Sync</span>
              </button>
              <span className="hidden md:inline text-[#525B6C] pl-1">{data.admin.displayName}</span>
            </div>
          </header>

          {/* Mandatory MFA Prompt for Super Admin */}
          {data.admin.staffRole === "SUPER_ADMIN" && !data.admin.mfaEnabled && (
            <div className="mx-4 sm:mx-6 mt-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                <strong>Security Policy:</strong> Authenticator TOTP MFA is mandatory for Super Admin accounts. Enroll now to protect privileged controls.
              </span>
              <button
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

          {/* Module Body */}
          <main className="p-4 sm:p-6 flex-1 max-w-[1400px] w-full mx-auto">
            {tab === "dashboard" && (
              <div className="space-y-6">
                {/* KPI Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-4 text-xs">
                  {[
                    { label: "Total Enquiries", value: data.metrics.totalEnquiries },
                    { label: "New Enquiries", value: data.metrics.newEnquiries },
                    { label: "Follow-ups", value: data.metrics.followUpEnquiries },
                    { label: "Converted", value: data.metrics.convertedEnquiries },
                    { label: "Closed", value: data.metrics.closedEnquiries },
                    { label: "Customers", value: data.metrics.registeredCustomers },
                    { label: "Published Services", value: data.metrics.activeServices },
                    { label: "Active Products", value: data.metrics.activeProducts },
                    { label: "Published Pages", value: data.metrics.publishedPages },
                    { label: "Open Support", value: data.metrics.openTickets },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-4"
                    >
                      <div className="text-[#525B6C]">{kpi.label}</div>
                      <div className="text-2xl font-medium mt-1 tabular-nums">{kpi.value}</div>
                    </div>
                  ))}
                </div>

                {/* Quick Actions + Recent Enquiries */}
                <div className="grid lg:grid-cols-12 gap-6 text-xs">
                  <div className="lg:col-span-7 bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-medium">Recent Enquiries</h2>
                      <button onClick={() => setTab("enquiries")} className="text-[#0968D5] font-medium cursor-pointer">
                        View all →
                      </button>
                    </div>
                    {data.recentEnquiries.length === 0 ? (
                      <p className="text-[#525B6C] py-4">No enquiries submitted yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-white/5">
                        {data.recentEnquiries.map((e) => (
                          <div key={e.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-medium">{e.fullName}</span> ·{" "}
                              <span className="text-[#525B6C]">{e.interestedService}</span>
                              <div className="text-[11px] text-[#525B6C]">{e.city} · {e.createdAt}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#0968D5] font-medium">
                              {e.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-3">
                      <h2 className="text-sm font-medium">Website Quick Actions</h2>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button onClick={() => setTab("homepage")} className="p-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                          Edit Homepage
                        </button>
                        <button onClick={() => setTab("services")} className="p-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                          Publish Service
                        </button>
                        <button onClick={() => setTab("banners")} className="p-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                          Upload Banner
                        </button>
                        <button onClick={() => setTab("blogs")} className="p-3 rounded-lg border border-slate-200 dark:border-white/10 text-left hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer font-medium">
                          Write Blog
                        </button>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
                      <h2 className="text-sm font-medium">Enquiries by Service</h2>
                      {data.analytics.enquiriesByService.length === 0 ? (
                        <p className="text-[#525B6C]">No breakdown data yet.</p>
                      ) : (
                        data.analytics.enquiriesByService.map((row) => (
                          <div key={row.label} className="flex justify-between py-1 border-b border-slate-100 dark:border-white/5 last:border-0">
                            <span>{row.label}</span>
                            <span className="font-mono font-medium">{row.count}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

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
              <StaffModule data={data} onRefresh={fetchOverview} onToast={showToast} />
            )}
            {(tab === "audit" || tab === "settings" || tab === "seo") && (
              <SettingsAuditSeoModule mode={tab} data={data} onRefresh={fetchOverview} onToast={showToast} />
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
