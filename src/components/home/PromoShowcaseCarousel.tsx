"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";
import type { BannerItem } from "@/lib/types";

const FALLBACK_BANNERS: BannerItem[] = [
  {
    id: "fallback_1",
    eyebrow: "Four-bureau monitoring",
    title: "Track your credit health across every major bureau",
    description:
      "Understand credit profile factors, explore repayment checklists, and connect with an advisor.",
    desktopImage: "/credit-help-center-logo.jpg",
    mobileImage: "/credit-help-center-logo.jpg",
    ctaLabel: "Open enquiry form",
    destinationUrl: "/enquiry",
    highlights: ["Human advisory callback", "Clear factor checklists"],
    displayOrder: 1,
    active: true,
    updatedAt: "16 Dec 2026",
  },
];

export default function PromoShowcaseCarousel({
  banners = FALLBACK_BANNERS,
}: {
  banners?: BannerItem[];
}) {
  const activeSlides = banners.filter((b) => b.active).length > 0 ? banners.filter((b) => b.active) : FALLBACK_BANNERS;
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoverOrFocus, setHoverOrFocus] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIdx = index % activeSlides.length;
  const shouldAutoPlay = !reducedMotion && !paused && !hoverOrFocus && activeSlides.length > 1;

  useEffect(() => {
    if (!shouldAutoPlay) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % activeSlides.length);
    }, 6800);
    return () => clearInterval(timer);
  }, [shouldAutoPlay, activeSlides.length]);

  const active = activeSlides[safeIdx];
  const prev = () => setIndex((i) => (i - 1 + activeSlides.length) % activeSlides.length);
  const next = () => setIndex((i) => (i + 1) % activeSlides.length);

  return (
    <div
      onMouseEnter={() => setHoverOrFocus(true)}
      onMouseLeave={() => setHoverOrFocus(false)}
      onFocus={() => setHoverOrFocus(true)}
      onBlur={() => setHoverOrFocus(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 45) {
          if (dx < 0) next();
          else prev();
        }
      }}
      className="relative rounded-2xl overflow-hidden bg-[#11141C] border border-white/10 text-[#EEF0F5]"
    >
      <div className="relative p-7 sm:p-10 min-h-[280px] flex flex-col justify-between">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: MOTION_DURATION.control, ease: MOTION_EASE.standard }}
            className="grid md:grid-cols-[1.5fr_0.9fr] gap-8 items-center"
          >
            <div>
              <span className="text-xs font-mono text-[#A3A9B8]">{active.eyebrow}</span>
              <h3 className="text-2xl sm:text-3xl font-medium leading-tight tracking-[-0.02em] text-white mt-2">
                {active.title}
              </h3>
              <p className="text-sm text-[#A3A9B8] mt-3 max-w-xl leading-relaxed">
                {active.description}
              </p>

              {active.highlights && active.highlights.length > 0 && (
                <div className="flex flex-wrap gap-4 mt-4 text-xs text-[#EEF0F5]">
                  {active.highlights.map((h) => (
                    <span key={h} className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#4CC38A]" strokeWidth={1.5} />
                      <span>{h}</span>
                    </span>
                  ))}
                </div>
              )}

              <Link
                href={active.destinationUrl || "/enquiry"}
                className="mt-6 inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#EEF0F5] text-[#11141C] hover:bg-white text-xs font-medium transition-colors"
              >
                <span>{active.ctaLabel || "Learn more"}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Link>
            </div>

            <div className="hidden md:flex flex-col gap-3 items-end">
              {active.desktopImage && active.desktopImage !== "/credit-help-center-logo.jpg" ? (
                <div className="w-full max-w-[260px] rounded-xl overflow-hidden border border-white/[0.1] bg-[#1A1E28]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={active.desktopImage}
                    alt={active.title}
                    className="w-full h-36 object-cover"
                  />
                </div>
              ) : (
                <>
                  <div className="w-full max-w-[230px] rounded-xl bg-[#1A1E28] border border-white/[0.08] p-4">
                    <div className="flex items-center justify-between text-xs text-[#A3A9B8] mb-2">
                      <span>Platform highlight</span>
                      <TrendingUp className="w-3.5 h-3.5 text-[#4CC38A]" strokeWidth={1.5} />
                    </div>
                    <p className="text-lg font-medium tabular-nums text-white">Verified terms</p>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">Updated via CMS</p>
                  </div>
                  <div className="w-full max-w-[230px] rounded-lg bg-[#1A1E28] border border-white/[0.08] px-4 py-2.5 text-xs text-[#A3A9B8] flex items-center justify-between">
                    <span>Callback support</span>
                    <span className="font-mono text-[#4CC38A]">0 impact</span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom Controls */}
        <div className="mt-6 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            {activeSlides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show slide ${i + 1}: ${s.title}`}
                onClick={() => setIndex(i)}
                className="group min-w-[24px] min-h-[24px] flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                    i === safeIdx ? "w-7 bg-[#0968D5]" : "w-2 bg-white/30 group-hover:bg-white/55"
                  }`}
                />
              </button>
            ))}
          </div>

          {activeSlides.length > 1 && (
            <div className="flex items-center gap-2">
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Resume showcase rotation" : "Pause showcase rotation"}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer transition-colors"
                >
                  {paused ? (
                    <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
                  ) : (
                    <Pause className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  <span>{paused ? "Resume" : "Pause"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={prev}
                aria-label="Previous showcase slide"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next showcase slide"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
