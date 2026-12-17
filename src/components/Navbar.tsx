"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  PhoneCall,
  Smartphone,
  User,
  X,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  QrCode,
  Menu,
} from "lucide-react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";
import {
  createSeedNavigation,
  createSeedSettings,
} from "@/lib/seed-v1";
import type { GeneralSettings, NavigationConfig } from "@/lib/types";

const DEFAULT_NAV = createSeedNavigation();
const DEFAULT_SETTINGS = createSeedSettings();

export default function Navbar({
  onOpenLogin,
  onSelectProduct,
  navigationProp,
  settingsProp,
}: {
  onOpenLogin?: () => void;
  onSelectProduct?: (product: string) => void;
  navigationProp?: NavigationConfig;
  settingsProp?: GeneralSettings;
}) {
  const router = useRouter();
  const [fetchedNav, setFetchedNav] = useState<NavigationConfig | null>(null);
  const [fetchedSettings, setFetchedSettings] = useState<GeneralSettings | null>(null);
  const navConfig = navigationProp ?? fetchedNav ?? DEFAULT_NAV;
  const settings = settingsProp ?? fetchedSettings ?? DEFAULT_SETTINGS;
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [expertModalOpen, setExpertModalOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [session, setSession] = useState<{
    authenticated: boolean;
    firstName?: string;
    mobileNo?: string;
  }>({ authenticated: false });

  useEffect(() => {
    if (navigationProp && settingsProp) return;
    fetch("/api/public/site")
      .then((r) => r.json())
      .then((data) => {
        if (data?.response?.navigation) setFetchedNav(data.response.navigation);
        if (data?.response?.settings) setFetchedSettings(data.response.settings);
      })
      .catch(() => {});
  }, [navigationProp, settingsProp]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadSession = () => {
      fetch("/api/customer/auth/session")
        .then((r) => r.json())
        .then((data) => {
          if (!mounted) return;
          if (data?.response?.authenticated) {
            const fullName = String(data.response.user?.fullName || "Customer");
            setSession({
              authenticated: true,
              firstName: fullName.split(" ")[0],
              mobileNo: data.response.user?.emailId || data.response.user?.mobileNo,
            });
          } else {
            setSession({ authenticated: false });
          }
        })
        .catch(() => {});
    };
    loadSession();
    window.addEventListener("chc-auth-changed", loadSession);
    return () => {
      mounted = false;
      window.removeEventListener("chc-auth-changed", loadSession);
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/customer/auth/logout", { method: "POST" });
    setSession({ authenticated: false });
    window.dispatchEvent(new Event("chc-auth-changed"));
    setUserMenuOpen(false);
    router.push("/");
    router.refresh();
  };

  const visibleHeaderMenus = [...navConfig.headerMenus]
    .filter((m) => m.visible)
    .sort((a, b) => a.order - b.order);

  const visibleMobileLinks = navConfig.mobileLinks.filter((l) => l.visible);

  return (
    <>
      {/* Top Utility Bar */}
      <div className="bg-[#111827] text-white text-xs border-b border-white/[0.08]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <div className="hidden sm:flex items-center gap-2 text-[#A3A9B8] font-normal">
            <ShieldCheck className="w-4 h-4 text-[#4CC38A]" strokeWidth={1.5} />
            <span>Financial services directory &amp; enquiry platform · Demo credit tools</span>
          </div>
          <div className="flex items-center gap-4 ml-auto font-medium text-[13px]">
            <button
              onClick={() => setExpertModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#EEF0F5] hover:text-white transition-colors cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Talk to expert</span>
            </button>
            <span className="text-white/20">|</span>
            <button
              onClick={() => setAppModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#EEF0F5] hover:text-white transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Get the app</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <motion.header
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: MOTION_DURATION.instant, ease: MOTION_EASE.standard }}
        className={`sticky top-0 z-40 bg-white border-b border-slate-900/[0.08] transition-shadow duration-150 ${
          scrolled ? "shadow-[0_1px_3px_rgba(17,24,39,0.06)]" : ""
        }`}
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 min-w-0">
            <Image
              src={settings.logoUrl || "/credit-help-center-logo.jpg"}
              alt={`${settings.websiteName} logo`}
              width={36}
              height={36}
              className="h-9 w-9 object-contain mix-blend-multiply rounded-lg shrink-0"
              priority
            />
            <div className="flex flex-col leading-none">
              <span className="text-[16px] font-semibold tracking-tight text-[#111827]">
                {settings.websiteName}
              </span>
              <span className="hidden sm:block mt-0.5 text-[11px] font-normal text-[#525B6C]">
                {settings.tagline}
              </span>
            </div>
          </Link>

          {/* Primary Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {visibleHeaderMenus.map((menu) => (
              <div
                key={menu.id}
                className="relative"
                onMouseEnter={() => setOpenMenu(menu.id)}
              >
                <button
                  type="button"
                  aria-expanded={openMenu === menu.id}
                  aria-haspopup="true"
                  onClick={() => setOpenMenu(openMenu === menu.id ? null : menu.id)}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0968D5] ${
                    openMenu === menu.id
                      ? "text-[#0968D5] bg-[#ECEFF4]"
                      : "text-[#111827] hover:text-[#0968D5]"
                  }`}
                >
                  <span>{menu.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-60 transition-transform duration-150 ${
                      openMenu === menu.id ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.5}
                  />
                </button>

                <AnimatePresence>
                  {openMenu === menu.id && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: MOTION_DURATION.dropdown, ease: MOTION_EASE.standard }}
                      className="absolute left-0 top-full pt-2 w-72 z-50"
                    >
                      <div className="bg-white rounded-xl shadow-[0_8px_24px_rgba(17,24,39,0.08)] border border-slate-900/[0.08] p-3">
                        <ul className="space-y-1">
                          {menu.items
                            .filter((item) => item.visible)
                            .map((item) => (
                              <li key={`${menu.id}-${item.label}`}>
                                <Link
                                  href={item.href}
                                  onClick={() => {
                                    setOpenMenu(null);
                                    if (item.href === "/#marketplace" && onSelectProduct) {
                                      onSelectProduct(item.label);
                                    }
                                  }}
                                  className="flex items-center justify-between text-[13px] font-medium text-[#111827] hover:text-[#0968D5] hover:bg-[#F5F7FA] px-3 py-2 rounded-lg transition-colors"
                                >
                                  <span>{item.label}</span>
                                  {item.tag && (
                                    <span className="text-[11px] font-mono text-[#15803D]">
                                      {item.tag}
                                    </span>
                                  )}
                                </Link>
                              </li>
                            ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              {session.authenticated ? (
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-900/[0.12] text-[#111827] bg-[#F5F7FA] hover:bg-[#ECEFF4] text-[13px] font-medium transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-full bg-[#111827] text-white flex items-center justify-center text-xs font-medium">
                    {session.firstName?.[0] ?? "A"}
                  </span>
                  <span className="hidden sm:inline">{session.firstName ?? "Account"}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#4B5565]" strokeWidth={1.5} />
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => (onOpenLogin ? onOpenLogin() : router.push("/login"))}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#111827] hover:text-[#0968D5] text-xs sm:text-[14px] font-medium transition-colors cursor-pointer"
                  >
                    <span>Sign In</span>
                  </button>
                  <Link
                    href="/enquiry"
                    className="hidden sm:inline-flex items-center h-9 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-[13px] font-medium transition-colors"
                  >
                    Enquire Now
                  </Link>
                </div>
              )}

              {userMenuOpen && session.authenticated && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-900/[0.08] py-2 z-50">
                  <Link
                    href="/myaccount/dashboard"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#111827] hover:bg-[#F5F7FA] hover:text-[#0968D5]"
                  >
                    <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
                    <span>MyAccount Dashboard</span>
                  </Link>
                  <Link
                    href="/myaccount/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#111827] hover:bg-[#F5F7FA] hover:text-[#0968D5]"
                  >
                    <User className="w-4 h-4" strokeWidth={1.5} />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    href="/myaccount/linked-accounts"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#111827] hover:bg-[#F5F7FA] hover:text-[#0968D5]"
                  >
                    <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                    <span>Linked Accounts</span>
                  </Link>
                  <hr className="my-1.5 border-slate-900/[0.08]" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-900/[0.12] text-[#111827] hover:bg-[#F5F7FA] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.5} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: MOTION_DURATION.dropdown, ease: MOTION_EASE.standard }}
              className="lg:hidden bg-white border-t border-slate-900/[0.08] px-4 py-4 space-y-3 shadow-lg"
            >
              <div className="grid grid-cols-2 gap-2 text-xs font-medium text-[#111827]">
                {visibleMobileLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2.5 rounded-lg bg-[#F5F7FA] hover:bg-[#ECEFF4]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              {!session.authenticated && (
                <div className="flex gap-2 pt-2 border-t border-slate-900/[0.08]">
                  <Link
                    href="/enquiry"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-lg bg-[#0968D5] text-white text-xs font-medium"
                  >
                    Enquire Now
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (onOpenLogin) onOpenLogin();
                      else router.push("/login");
                    }}
                    className="flex-1 py-2.5 rounded-lg border border-slate-900/[0.14] text-[#111827] text-xs font-medium cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Talk to Expert Modal */}
      {expertModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B0D14]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-900/[0.08] relative">
            <button
              onClick={() => setExpertModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-[#525B6C] hover:text-[#111827] cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <h3 className="text-lg font-medium text-[#111827]">
              Talk to {settings.websiteName} advisory
            </h3>
            <p className="text-xs text-[#4B5565] mt-1 mb-4">
              {settings.businessHours}
            </p>
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.08]">
                <div className="text-xs text-[#525B6C]">Toll-free advisory helpline</div>
                <div className="text-lg font-medium text-[#111827] tabular-nums mt-0.5">
                  {settings.contactNumber}
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.08]">
                <div className="text-xs text-[#525B6C]">Support email</div>
                <div className="font-medium text-[#0968D5] mt-0.5">{settings.supportEmail}</div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Link
                href="/enquiry"
                onClick={() => setExpertModalOpen(false)}
                className="px-4 py-2 bg-[#0968D5] text-white rounded-lg text-sm font-medium hover:bg-[#0652AD]"
              >
                Request Callback
              </Link>
              <button
                onClick={() => setExpertModalOpen(false)}
                className="px-4 py-2 bg-[#ECEFF4] text-[#111827] rounded-lg text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Get The App Modal */}
      {appModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B0D14]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl border border-slate-900/[0.08] relative text-center">
            <button
              onClick={() => setAppModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-[#525B6C] hover:text-[#111827] cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <div className="w-12 h-12 rounded-xl bg-[#F5F7FA] border border-slate-900/[0.08] text-[#0968D5] flex items-center justify-center mx-auto mb-3">
              <QrCode className="w-6 h-6" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-medium text-[#111827]">{settings.websiteName} Mobile</h3>
            <p className="text-xs text-[#4B5565] mt-1 mb-4">
              Track enquiries, compare financial services, and estimate EMIs from any device.
            </p>
            <button
              onClick={() => setAppModalOpen(false)}
              className="w-full py-2.5 bg-[#0968D5] text-white rounded-lg text-sm font-medium hover:bg-[#0652AD] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
