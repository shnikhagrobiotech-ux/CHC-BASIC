"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  User,
} from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import LoginModal from "./LoginModal";

const PORTAL_LINKS = [
  { href: "/myaccount/dashboard", label: "Overview & Enquiries", icon: LayoutDashboard },
  { href: "/myaccount/profile", label: "My Profile", icon: User },
  { href: "/myaccount/preferences", label: "Preferences", icon: Bell },
  { href: "/myaccount/support", label: "Support Requests", icon: HelpCircle },
];

export default function MyAccountShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [authState, setAuthState] = useState<"loading" | "authed" | "anon">("loading");
  const [loginOpen, setLoginOpen] = useState(false);

  const checkSession = () => {
    fetch("/api/customer/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (d?.response?.authenticated) {
          setAuthState("authed");
        } else {
          setAuthState("anon");
        }
      })
      .catch(() => setAuthState("anon"));
  };

  useEffect(() => {
    checkSession();
    window.addEventListener("chc-auth-changed", checkSession);
    return () => window.removeEventListener("chc-auth-changed", checkSession);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/customer/auth/logout", { method: "POST" });
    setAuthState("anon");
    window.dispatchEvent(new Event("chc-auth-changed"));
    router.push("/");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar onOpenLogin={() => setLoginOpen(true)} />

      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-7 flex-1">
        {authState === "loading" ? (
          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-12 flex flex-col items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0968D5] pb-spin" />
            <p className="text-xs text-[#525B6C] mt-3">Loading customer portal...</p>
          </div>
        ) : authState === "anon" ? (
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-900/[0.08] p-8 text-center shadow-[0_1px_2px_rgba(17,24,39,0.05)] mt-8">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#0968D5] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-xl font-medium text-[#111827]">Sign in to your customer portal</h1>
            <p className="text-xs text-[#4B5565] mt-2 mb-6 leading-relaxed">
              Sign in with Email OTP or Google to track your submitted enquiries, update communication preferences, and view support replies.
            </p>
            <button
              onClick={() => setLoginOpen(true)}
              className="px-6 py-2.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white font-medium text-sm transition-colors cursor-pointer"
            >
              Sign in with Email / Google
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-3 bg-white rounded-xl border border-slate-900/[0.08] overflow-hidden shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
              <div className="bg-[#11141C] text-[#EEF0F5] px-5 py-4 border-b border-white/[0.08]">
                <p className="text-xs text-[#A3A9B8] font-medium">Credit Help Center</p>
                <p className="text-sm font-medium mt-0.5 text-white">Customer Portal</p>
              </div>
              <nav className="p-2 space-y-1">
                {PORTAL_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                        active
                          ? "bg-[#EFF6FF] text-[#0968D5]"
                          : "text-[#4B5565] hover:bg-[#F5F7FA] hover:text-[#111827]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer mt-2"
                >
                  <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>Logout</span>
                </button>
              </nav>
            </aside>

            <main className="lg:col-span-9 space-y-5">
              <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
                <h1 className="text-xl sm:text-2xl font-medium text-[#111827] tracking-[-0.015em]">
                  {title}
                </h1>
                {subtitle && <p className="text-xs text-[#4B5565] mt-1">{subtitle}</p>}
              </div>
              {children}
            </main>
          </div>
        )}
      </div>

      <Footer />
      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        redirectTo={pathname || "/myaccount/dashboard"}
      />
    </div>
  );
}
