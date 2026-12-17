"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, TrendingUp } from "lucide-react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

export interface IllustrativeBureau {
  name: "CIBIL" | "EXPERIAN" | "EQUIFAX" | "HIGHMARK";
  score: number;
  delta: string;
  rating: "Excellent" | "Good" | "Fair" | "Low";
}

export const SAMPLE_BUREAUS: IllustrativeBureau[] = [
  { name: "CIBIL", score: 782, delta: "+13 pts vs prev. month", rating: "Excellent" },
  { name: "EXPERIAN", score: 796, delta: "+8 pts vs prev. month", rating: "Excellent" },
  { name: "EQUIFAX", score: 774, delta: "+6 pts vs prev. month", rating: "Good" },
  { name: "HIGHMARK", score: 761, delta: "+5 pts vs prev. month", rating: "Good" },
];

const ARC_LEN = 252;

function getBandColor(score: number): string {
  if (score >= 780) return "#16A34A";
  if (score >= 730) return "#0968D5";
  if (score >= 670) return "#D97706";
  return "#DC2626";
}

export default function HeroScoreGauge({
  onActionClick,
}: {
  onActionClick?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.25 });
  const reducedMotion = useReducedMotion();

  const [selectedIdx, setSelectedIdx] = useState(0);
  const active = SAMPLE_BUREAUS[selectedIdx];
  const [animatedScore, setAnimatedScore] = useState(active.score);

  useEffect(() => {
    if (!inView || reducedMotion) return;

    const startScore = Math.max(300, active.score - 36);
    const targetScore = active.score;
    const duration = 420;
    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setAnimatedScore(Math.round(startScore + (targetScore - startScore) * eased));
      if (elapsed < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active.score, inView, reducedMotion]);

  const displayedScore = reducedMotion ? active.score : animatedScore;
  const progress = Math.max(0, Math.min(1, (displayedScore - 300) / 600));
  const dashOffset = ARC_LEN * (1 - progress);
  const arcColor = getBandColor(active.score);

  return (
    <div
      ref={containerRef}
      className="bg-white rounded-2xl p-5 sm:p-6 text-[#111827] relative border border-slate-900/[0.08] shadow-[0_8px_24px_rgba(17,24,39,0.06)]"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <p className="text-sm font-medium text-[#111827]">Credit score preview</p>
          <p className="text-xs text-[#525B6C]">Sample illustrative figure</p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-mono text-[#15803D]">
          <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>{active.delta.replace(" vs prev. month", "")}</span>
        </span>
      </div>

      {/* Accessible SVG Gauge */}
      <div
        className="flex flex-col items-center justify-center py-2"
        role="img"
        aria-label={`Illustrative ${active.name} credit score ${active.score} out of 900, rated ${active.rating}`}
      >
        <svg className="w-full max-w-[208px] overflow-visible" viewBox="0 0 200 116" aria-hidden="true">
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#E5E9F0"
            strokeLinecap="round"
            strokeWidth="11"
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={arcColor}
            strokeDasharray={ARC_LEN}
            strokeDashoffset={inView ? dashOffset : ARC_LEN}
            strokeLinecap="round"
            strokeWidth="11"
            style={{ transition: "stroke 180ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
          <text
            x="100"
            y="84"
            textAnchor="middle"
            fontSize="36"
            fontWeight="500"
            fill="#111827"
            className="tabular-nums"
          >
            {displayedScore}
          </text>
          <text
            x="100"
            y="104"
            textAnchor="middle"
            fontSize="12"
            fontWeight="500"
            fill="#4B5565"
          >
            {active.rating} band
          </text>
        </svg>
      </div>

      {/* Bureau Tabs */}
      <div className="grid grid-cols-4 gap-1 my-4 bg-[#F5F7FA] p-1 rounded-lg border border-slate-900/[0.06]">
        {SAMPLE_BUREAUS.map((b, idx) => {
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={b.name}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`relative py-1.5 rounded-md text-[11px] font-medium text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0968D5] ${
                isSelected ? "text-white" : "text-[#4B5565] hover:text-[#111827]"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="hero-bureau-pill"
                  transition={{ duration: MOTION_DURATION.control, ease: MOTION_EASE.standard }}
                  className="absolute inset-0 rounded-md bg-[#111827]"
                />
              )}
              <span className="relative z-10">{b.name}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onActionClick}
        className="w-full h-10 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-[background-color,transform] duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0968D5]"
      >
        <span>Open credit report</span>
        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}
