"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Banknote,
  Briefcase,
  CreditCard,
  ExternalLink,
  Gauge,
  Home,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginModal from "@/components/LoginModal";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";
import HeroScoreGauge from "@/components/home/HeroScoreGauge";
import CreditCard3D from "@/components/home/CreditCard3D";
import StickyCreditStory from "@/components/home/StickyCreditStory";
import PromoShowcaseCarousel from "@/components/home/PromoShowcaseCarousel";
import AdvancedEmiEstimator from "@/components/home/AdvancedEmiEstimator";
import FaqAccordion from "@/components/home/FaqAccordion";
import {
  IllustrationBusinessFinance,
  IllustrationCreditDocument,
  IllustrationInvestmentCurve,
  IllustrationLayeredCards,
  IllustrationPropertyHome,
  IllustrationRepaymentChart,
  IllustrationScoreDial,
} from "@/components/home/FinancialIllustrations";
import {
  MOTION_DURATION,
  MOTION_EASE,
  staggerGridVariant,
  tileItemVariant,
} from "@/lib/motion";
import type {
  BannerItem,
  FinancialProduct,
  FinancialService,
  GeneralSettings,
  HomepageContent,
  HomepageSectionKey,
  NavigationConfig,
} from "@/lib/types";

interface HomeClientProps {
  isPreview: boolean;
  homepage: HomepageContent;
  services: FinancialService[];
  products: FinancialProduct[];
  banners: BannerItem[];
  navigation: NavigationConfig;
  settings: GeneralSettings;
}

type CategoryFilter = "ALL" | FinancialService["category"];

function getServiceIllustration(slug: string, category: FinancialService["category"]) {
  if (slug.includes("personal")) return <IllustrationRepaymentChart />;
  if (slug.includes("card") || category === "Credit Cards") return <IllustrationLayeredCards />;
  if (slug.includes("score") || category === "Credit Score") return <IllustrationScoreDial />;
  if (slug.includes("improve") || category === "Credit Improvement")
    return <IllustrationCreditDocument />;
  if (slug.includes("home")) return <IllustrationPropertyHome />;
  if (slug.includes("business")) return <IllustrationBusinessFinance />;
  return <IllustrationInvestmentCurve />;
}

function getServiceIcon(icon: FinancialService["icon"]) {
  switch (icon) {
    case "credit-card":
      return <CreditCard className="w-4 h-4" strokeWidth={1.5} />;
    case "home":
      return <Home className="w-4 h-4" strokeWidth={1.5} />;
    case "briefcase":
      return <Briefcase className="w-4 h-4" strokeWidth={1.5} />;
    case "gauge":
      return <Gauge className="w-4 h-4" strokeWidth={1.5} />;
    case "shield-check":
      return <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />;
    case "trending-up":
      return <TrendingUp className="w-4 h-4" strokeWidth={1.5} />;
    default:
      return <Banknote className="w-4 h-4" strokeWidth={1.5} />;
  }
}

const SERVICE_TABS: { id: CategoryFilter; label: string }[] = [
  { id: "ALL", label: "All categories" },
  { id: "Loans", label: "Loans" },
  { id: "Credit Cards", label: "Credit cards" },
  { id: "Credit Score", label: "Credit score" },
  { id: "Credit Improvement", label: "Credit improvement" },
];

export default function HomeClient({
  isPreview,
  homepage,
  services,
  products,
  banners,
  navigation,
  settings,
}: HomeClientProps) {
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [redirectTarget, setRedirectTarget] = useState("/myaccount/dashboard");
  const [category, setCategory] = useState<CategoryFilter>("ALL");

  useEffect(() => {
    let mounted = true;
    const syncAuth = () => {
      fetch("/api/MSP/api/v1/myAccount/session")
        .then((r) => r.json())
        .then((data) => {
          if (mounted) setAuthenticated(Boolean(data?.response?.authenticated));
        })
        .catch(() => {});
    };
    syncAuth();
    window.addEventListener("chc-auth-changed", syncAuth);
    return () => {
      mounted = false;
      window.removeEventListener("chc-auth-changed", syncAuth);
    };
  }, []);

  const navigateOrPrompt = (href: string, requiresAuth = true) => {
    if (requiresAuth && !authenticated) {
      setRedirectTarget(href);
      setLoginOpen(true);
      return;
    }
    router.push(href);
  };

  const filteredServices =
    category === "ALL" ? services : services.filter((s) => s.category === category);

  const featuredProducts = products.filter((p) => p.featured);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 4);

  const renderSection = (key: HomepageSectionKey) => {
    if (!homepage.visibleSections[key]) return null;

    switch (key) {
      case "hero":
        return (
          <section
            key="hero"
            className="relative py-12 lg:py-20 bg-[#F5F7FA] border-b border-slate-900/[0.08]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: MOTION_DURATION.hero, ease: MOTION_EASE.standard }}
                className="lg:col-span-6 space-y-6"
              >
                <p className="text-xs font-mono text-[#525B6C]">{homepage.heroEyebrow}</p>

                <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-medium text-[#111827] tracking-[-0.03em] leading-[1.06]">
                  {homepage.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-[#4B5565] max-w-xl leading-relaxed">
                  {homepage.heroDescription}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={homepage.heroPrimaryCtaHref || "/enquiry"}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-sm font-medium transition-colors"
                  >
                    <span>{homepage.heroPrimaryCtaLabel || "Request callback enquiry"}</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </Link>
                  <a
                    href={homepage.heroSecondaryCtaHref || "#marketplace"}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#ECEFF4] hover:bg-[#E2E7F0] border border-slate-900/[0.08] text-[#111827] text-sm font-medium transition-colors"
                  >
                    <span>{homepage.heroSecondaryCtaLabel || "Explore services"}</span>
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: MOTION_DURATION.hero,
                  delay: 0.08,
                  ease: MOTION_EASE.standard,
                }}
                className="lg:col-span-6"
              >
                {homepage.heroArtworkImage ? (
                  <div className="rounded-2xl overflow-hidden border border-slate-900/[0.08] bg-white shadow-[0_8px_24px_rgba(17,24,39,0.06)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={homepage.heroArtworkImage}
                      alt="Credit Help Center hero artwork"
                      className="w-full h-[360px] object-cover"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-[1.05fr_0.95fr] gap-4 items-center">
                    <HeroScoreGauge
                      onActionClick={() => navigateOrPrompt("/myaccount/dashboard", true)}
                    />

                    <div className="space-y-4">
                      <CreditCard3D baseRotateDeg={-2} className="hidden sm:block" />

                      <div className="bg-white border border-slate-900/[0.08] rounded-xl p-5 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
                        <div className="flex items-center justify-between text-xs text-[#525B6C]">
                          <span>Illustrative EMI sample</span>
                          <span className="font-mono">3 yrs · 10.75%</span>
                        </div>
                        <p className="text-3xl font-medium text-[#111827] tabular-nums mt-1">
                          ₹16,310
                        </p>
                        <div className="mt-3 pt-2.5 border-t border-slate-900/[0.08] flex items-center justify-between text-xs">
                          <span className="text-[#4B5565] tabular-nums">₹5,00,000 principal</span>
                          <a href="#emi-estimator" className="font-medium text-[#0968D5] hover:underline">
                            Calculate →
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </section>
        );

      case "services":
        return (
          <section
            key="services"
            id="marketplace"
            className="py-16 lg:py-20 bg-white border-b border-slate-900/[0.08]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-8 gap-4">
                <div>
                  <span className="text-xs font-medium text-[#0968D5]">Explore options</span>
                  <h2 className="text-2xl sm:text-4xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
                    {homepage.servicesHeading}
                  </h2>
                  <p className="text-sm text-[#4B5565] max-w-xl mt-2">
                    {homepage.servicesSubheading}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Service categories"
                  className="inline-flex flex-wrap gap-1 bg-[#F5F7FA] p-1 rounded-xl border border-slate-900/[0.08] w-fit"
                >
                  {SERVICE_TABS.map((t) => {
                    const active = category === t.id;
                    return (
                      <button
                        key={t.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setCategory(t.id)}
                        className={`relative px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          active ? "text-white bg-[#111827]" : "text-[#4B5565] hover:text-[#111827]"
                        }`}
                      >
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={category}
                  variants={staggerGridVariant}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4"
                >
                  {filteredServices.map((srv, idx) => (
                    <motion.div
                      key={srv.id}
                      variants={tileItemVariant}
                      className={`${
                        category === "ALL" && idx < 2 ? "lg:col-span-6" : category === "ALL" ? "lg:col-span-4" : "lg:col-span-6"
                      }`}
                    >
                      <Link
                        href={`/services/${srv.slug}`}
                        className="group h-full chc-product-card bg-[#F5F7FA] text-left rounded-2xl border border-slate-900/[0.08] p-6 flex flex-col justify-between"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-2 max-w-md">
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#525B6C]">
                              {getServiceIcon(srv.icon)}
                              <span>
                                0{idx + 1} · {srv.category}
                              </span>
                            </span>
                            <h3 className="text-lg sm:text-xl font-medium text-[#111827] group-hover:text-[#0968D5] transition-colors">
                              {srv.name}
                            </h3>
                            <p className="text-xs sm:text-sm text-[#4B5565] leading-relaxed">
                              {srv.shortDescription}
                            </p>
                          </div>

                          <div className="shrink-0">
                            {getServiceIllustration(srv.slug, srv.category)}
                          </div>
                        </div>

                        <div className="mt-5 pt-3 border-t border-slate-900/[0.08] flex items-center justify-between text-xs font-medium text-[#0968D5]">
                          <span>View service details &amp; enquire</span>
                          <ArrowRight
                            className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-150"
                            strokeWidth={1.5}
                          />
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        );

      case "featuredProducts":
        return (
          <section
            key="featuredProducts"
            className="py-16 bg-[#F5F7FA] border-b border-slate-900/[0.08]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <span className="text-xs font-medium text-[#0968D5]">Catalog showcase</span>
                  <h2 className="text-2xl sm:text-3xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
                    {homepage.featuredProductsHeading}
                  </h2>
                </div>
                <Link
                  href="/enquiry"
                  className="text-xs font-medium text-[#0968D5] hover:underline"
                >
                  Request tailored comparison →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {displayProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="bg-white rounded-xl border border-slate-900/[0.08] p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(17,24,39,0.05)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-mono text-[#525B6C]">{prod.category}</span>
                        {prod.featured && (
                          <span className="text-[11px] font-medium text-[#0968D5]">Featured</span>
                        )}
                      </div>
                      <h3 className="text-base font-medium text-[#111827]">{prod.name}</h3>
                      <p className="text-xs text-[#525B6C] mt-0.5">{prod.lenderName}</p>
                      <p className="text-xs text-[#4B5565] mt-2.5 leading-relaxed">
                        {prod.description}
                      </p>

                      <div className="mt-3 p-3 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.06] space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-[#525B6C]">Rate / APR</span>
                          <span className="font-medium text-[#111827] text-right">
                            {prod.interestRateOrApr}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#525B6C]">Fees</span>
                          <span className="font-medium text-[#111827] text-right">{prod.fees}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-900/[0.06]">
                      <Link
                        href={prod.externalUrl || "/enquiry"}
                        className="w-full h-9 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>{prod.ctaLabel || "Enquire Now"}</span>
                        {prod.externalUrl?.startsWith("http") ? (
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case "creditServices":
        return (
          <StickyCreditStory
            key="creditServices"
            heading={homepage.creditServiceHeading}
            subheading={homepage.creditServiceSubheading}
          />
        );

      case "banners":
        return (
          <section
            key="banners"
            className="py-12 lg:py-16 bg-white border-b border-slate-900/[0.08]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
              <div className="mb-6">
                <span className="text-xs font-medium text-[#0968D5]">Platform highlights</span>
                <h2 className="text-2xl sm:text-3xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
                  Clarity and consent-first control
                </h2>
              </div>
              <PromoShowcaseCarousel banners={banners} />
            </div>
          </section>
        );

      case "calculator":
        return (
          <AdvancedEmiEstimator
            key="calculator"
            heading={homepage.calculatorHeading}
            subheading={homepage.calculatorSubheading}
            onCheckEligibility={() => router.push("/enquiry")}
          />
        );

      case "partners":
        return (
          <section
            key="partners"
            className="py-12 bg-[#F5F7FA] border-b border-slate-900/[0.08]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="max-w-2xl">
                <span className="text-xs font-mono text-[#525B6C]">Verified disclosures</span>
                <h2 className="text-xl font-medium text-[#111827] mt-1">
                  {homepage.partnerHeading}
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5565] mt-1">{homepage.partnerNote}</p>
              </div>
              <Link
                href="/disclaimer"
                className="shrink-0 text-xs font-medium px-4 py-2 rounded-lg bg-white border border-slate-900/[0.08] text-[#111827] hover:bg-[#ECEFF4] transition-colors"
              >
                Read platform disclosures →
              </Link>
            </div>
          </section>
        );

      case "trust":
        return (
          <section key="trust" className="py-16 lg:py-20 bg-[#F5F7FA]">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
              <div className="max-w-2xl mb-8">
                <span className="text-xs font-medium text-[#0968D5]">Platform transparency</span>
                <h2 className="text-2xl sm:text-3xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
                  {homepage.trustHeading}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {homepage.trustPillars.map((item) => (
                  <div
                    key={item.title}
                    className="bg-white border border-slate-900/[0.08] rounded-xl p-6"
                  >
                    <span className="text-xs font-mono text-[#525B6C]">{item.eyebrow}</span>
                    <h3 className="text-base font-medium text-[#111827] mt-1.5">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#4B5565] mt-2 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case "faqs":
        return <FaqAccordion key="faqs" faqs={homepage.faqs} />;

      case "ctaBand":
        return (
          <section
            key="ctaBand"
            className="py-16 lg:py-20 bg-[#11141C] text-[#EEF0F5] border-t border-white/[0.08]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="text-xs font-mono text-[#A3A9B8]">{homepage.ctaBandEyebrow}</span>
                <h2 className="text-3xl sm:text-4xl font-medium text-white leading-tight tracking-[-0.02em]">
                  {homepage.ctaBandTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#A3A9B8] max-w-xl leading-relaxed">
                  {homepage.ctaBandDescription}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href={homepage.ctaBandPrimaryHref || "/enquiry"}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#11141C] text-sm font-medium transition-colors"
                  >
                    <span>{homepage.ctaBandPrimaryLabel || "Submit general enquiry"}</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </Link>
                  <Link
                    href="/calculators"
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-white/[0.08] text-[#EEF0F5] text-sm font-medium transition-colors"
                  >
                    <span>Open EMI &amp; SIP calculators</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-3">
                <div className="w-full max-w-[320px] rounded-xl bg-[#1A1E28] border border-white/[0.08] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-[#A3A9B8]">
                      <ShieldCheck className="w-4 h-4 text-[#4CC38A]" strokeWidth={1.5} />
                      <span>Soft enquiry mode</span>
                    </span>
                    <span className="font-mono text-[#4CC38A]">Active</span>
                  </div>
                  <div className="border-t border-white/[0.08] pt-3 flex items-center justify-between text-xs">
                    <span className="text-[#A3A9B8]">Advisory desk</span>
                    <span className="font-mono text-white tabular-nums">{settings.contactNumber}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
        {isPreview && (
          <div className="bg-[#0968D5] text-white text-xs py-2 px-4 text-center font-medium">
            Draft CMS Preview Mode — Changes shown here are unpublished. Return to{" "}
            <Link href="/admin" className="underline font-semibold">
              Admin Console
            </Link>{" "}
            to publish live.
          </div>
        )}

        <Navbar
          navigationProp={navigation}
          settingsProp={settings}
          onOpenLogin={() => {
            setRedirectTarget("/myaccount/dashboard");
            setLoginOpen(true);
          }}
          onSelectProduct={() => {
            const el = document.getElementById("marketplace");
            el?.scrollIntoView({ behavior: "smooth" });
          }}
        />

        <main className="flex-1">{homepage.sectionOrder.map((sec) => renderSection(sec))}</main>

        <Footer
          navigationProp={navigation}
          settingsProp={settings}
          footerSummary={homepage.footerSummary}
        />

        <CustomerSupportWidget />

        <LoginModal
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          redirectTo={redirectTarget}
        />
      </div>
    </MotionConfig>
  );
}
