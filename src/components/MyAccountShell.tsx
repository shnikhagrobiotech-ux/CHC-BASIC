"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import LoginModal from "./LoginModal";
import CustomerSupportWidget from "./CustomerSupportWidget";

export default function MyAccountShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [supportOpen, setSupportOpen] = useState(
    pathname.includes("/support") || pathname.includes("/preferences")
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/MSP/api/v1/myAccount/session")
      .then((r) => r.json())
      .then((data) => {
        setAuthenticated(Boolean(data?.response?.authenticated));
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/SSOSP/api/v1/oauth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const navItems = [
    {
      label: "Dashboard",
      href: "/myaccount/dashboard",
      icon: <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />,
    },
    {
      label: "My Profile",
      href: "/myaccount/profile",
      icon: <User className="w-4 h-4" strokeWidth={1.5} />,
    },
    {
      label: "Linked Accounts",
      href: "/myaccount/linked-accounts",
      icon: <Building2 className="w-4 h-4" strokeWidth={1.5} />,
      tag: "Finvu AA",
    },
    {
      label: "My Invoices",
      href: "/myaccount/download-invoice",
      icon: <FileText className="w-4 h-4" strokeWidth={1.5} />,
    },
  ];

  const supportItems = [
    { label: "FAQs", href: "/myaccount/support?tab=faqs" },
    { label: "Submit a query", href: "/myaccount/support?tab=query" },
    { label: "Contact us", href: "/myaccount/support?tab=contact" },
    { label: "Communication preferences", href: "/myaccount/preferences" },
  ];

  const sidebarContent = (
    <div className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-2.5 space-y-1">
      {navItems.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileMenuOpen(false)}
            className={`h-9 flex items-center justify-between px-2.5 rounded-lg text-[13px] transition-colors ${
              active
                ? "bg-[#ECEFF4] text-[#111827] font-medium"
                : "text-[#4B5565] hover:bg-[#F5F7FA] hover:text-[#111827]"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-4 flex justify-center shrink-0 ${active ? "text-[#0968D5]" : "text-[#525B6C]"}`}>
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {item.tag && (
                <span className="text-[11px] font-mono text-[#0968D5]">{item.tag}</span>
              )}
              <ChevronRight className="w-3.5 h-3.5 text-[#525B6C]" strokeWidth={1.5} />
            </div>
          </Link>
        );
      })}

      {/* Expandable Help & Support */}
      <div className="pt-2">
        <p className="px-2.5 pb-1 text-xs font-medium text-[#525B6C]">Support</p>
        <button
          onClick={() => setSupportOpen((v) => !v)}
          className={`w-full h-9 flex items-center justify-between px-2.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
            pathname.includes("/support") || pathname.includes("/preferences")
              ? "bg-[#ECEFF4] text-[#111827] font-medium"
              : "text-[#4B5565] hover:bg-[#F5F7FA] hover:text-[#111827]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
            <span>Help &amp; support</span>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#525B6C] transition-transform duration-150 ${
              supportOpen ? "rotate-180" : ""
            }`}
            strokeWidth={1.5}
          />
        </button>
        {supportOpen && (
          <div className="mt-1 pl-7 space-y-0.5">
            {supportItems.map((sub) => (
              <Link
                key={sub.label}
                href={sub.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                  pathname === sub.href
                    ? "text-[#0968D5] font-medium bg-[#F5F7FA]"
                    : "text-[#4B5565] hover:text-[#111827] hover:bg-[#F5F7FA]"
                }`}
              >
                {sub.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      <hr className="border-slate-900/[0.08] my-2" />

      <button
        onClick={handleLogout}
        className="w-full h-9 flex items-center justify-between px-2.5 rounded-lg text-[13px] text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <LogOut className="w-4 h-4" strokeWidth={1.5} />
          <span>Sign out</span>
        </div>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" strokeWidth={1.5} />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar />

      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-6 pb-20 flex-1">
        {/* Mobile Sidebar Toggle */}
        <div className="lg:hidden mb-4 flex items-center justify-between">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-900/[0.08] text-xs font-medium text-[#111827] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>Account menu</span>
          </button>
        </div>

        <div className="grid lg:grid-cols-[248px_1fr] gap-6 items-start">
          <aside className={`${mobileMenuOpen ? "block" : "hidden"} lg:block lg:sticky lg:top-20`}>
            {sidebarContent}
          </aside>

          <main className="min-w-0">
            {!authChecked ? (
              <div className="bg-white rounded-xl border border-slate-900/[0.08] p-12 flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0968D5] pb-spin" />
                <p className="text-xs text-[#525B6C] mt-3">Loading session...</p>
              </div>
            ) : !authenticated ? (
              <div className="bg-white rounded-xl border border-slate-900/[0.08] p-10 text-center">
                <h2 className="text-lg font-medium text-[#111827]">Session required</h2>
                <p className="text-xs text-[#4B5565] mt-1 mb-4">
                  Verify with OTP to access your MyAccount credit ledger
                </p>
                <LoginModal
                  open={true}
                  onClose={() => router.push("/")}
                  redirectTo={pathname}
                />
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>

      <Footer />
      <CustomerSupportWidget />
    </div>
  );
}
