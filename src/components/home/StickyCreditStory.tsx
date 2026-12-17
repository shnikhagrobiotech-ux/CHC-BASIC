"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  CheckCircle2,
  CreditCard,
  FileSearch,
  Gauge,
  Landmark,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

interface StoryStage {
  step: string;
  phase: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

const STORY_STAGES: StoryStage[] = [
  {
    step: "01",
    phase: "Discover",
    title: "Check your credit score",
    subtitle: "Multi-bureau overview",
    description:
      "Review credit score standing across CIBIL, Experian, Equifax, and CRIF Highmark in one unified dashboard",
    highlights: ["Factor breakdown guide", "Human advisory consultation"],
  },
  {
    step: "02",
    phase: "Understand",
    title: "Understand your credit report",
    subtitle: "Key factors & utilization",
    description:
      "Inspect repayment consistency, card utilization ratio, credit age, and enquiry history alongside ScoreFix discrepancy alerts",
    highlights: ["Factor impact breakdown", "Six-month score trend chart"],
  },
  {
    step: "03",
    phase: "Compare",
    title: "Compare financial products",
    subtitle: "Cards, loans & secured options",
    description:
      "Evaluate interest rates, fees, and estimated EMIs before choosing between personal loans, credit cards, or secured FD cards",
    highlights: ["Clear fee and limit table", "Real-time EMI comparison"],
  },
  {
    step: "04",
    phase: "Apply",
    title: "Submit an application cleanly",
    subtitle: "Instant quote preview",
    description:
      "Preview your quote breakdown and submit a recorded application directly inside MyAccount with reference tracking",
    highlights: ["Reference ID tracking", "Clear application status"],
  },
  {
    step: "05",
    phase: "Manage",
    title: "Manage disputes, accounts & support",
    subtitle: "Ongoing credit hygiene",
    description:
      "Track Finvu Account Aggregator bank consents, monitor bureau dispute fixes, download receipts, and message support",
    highlights: ["Granular AA consent controls", "Support ticket tracking"],
  },
];

function StageVisual({ activeIdx }: { activeIdx: number }) {
  const stage = STORY_STAGES[activeIdx];
  return (
    <div className="bg-[#11141C] border border-white/10 rounded-2xl p-6 sm:p-8 text-[#EEF0F5] min-h-[360px] flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-5">
        <div>
          <span className="text-xs font-mono text-[#A3A9B8]">
            {stage.step} · {stage.phase} · Sample preview
          </span>
          <h3 className="text-lg font-medium text-white mt-0.5">{stage.subtitle}</h3>
        </div>
        <div className="flex gap-1.5">
          {STORY_STAGES.map((s, idx) => (
            <span
              key={s.step}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                idx === activeIdx ? "w-6 bg-[#0968D5]" : "w-1.5 bg-white/25"
              }`}
            />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeIdx}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: MOTION_DURATION.control, ease: MOTION_EASE.standard }}
          className="flex-1 flex flex-col justify-center"
        >
          {activeIdx === 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#1A1E28] rounded-xl p-4 border border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#0968D5] flex items-center justify-center">
                    <Gauge className="w-5 h-5 text-white" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-xs text-[#A3A9B8]">Sample bureau view</p>
                    <p className="text-2xl font-medium tabular-nums">782 / 900</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#4CC38A]">Guided</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {[
                  ["CIBIL", "782"],
                  ["EXPERIAN", "796"],
                  ["EQUIFAX", "774"],
                  ["HIGHMARK", "761"],
                ].map(([name, val]) => (
                  <div key={name} className="bg-[#1A1E28] border border-white/[0.08] rounded-lg p-2.5">
                    <p className="text-[11px] text-[#A3A9B8]">{name}</p>
                    <p className="text-sm font-medium tabular-nums mt-0.5 text-white">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeIdx === 1 && (
            <div className="space-y-3">
              {[
                { label: "On-time payments", value: "100% (48/48)", pct: "96%", color: "bg-[#4CC38A]" },
                { label: "Credit utilization", value: "18%", pct: "78%", color: "bg-[#0968D5]" },
                { label: "Credit age", value: "6 yrs 4 mos", pct: "72%", color: "bg-[#A3A9B8]" },
              ].map((metric) => (
                <div key={metric.label} className="bg-[#1A1E28] rounded-xl p-3.5 border border-white/[0.08]">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-[#A3A9B8]">{metric.label}</span>
                    <span className="font-medium text-white tabular-nums">{metric.value}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className={`h-full rounded-full ${metric.color}`} style={{ width: metric.pct }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeIdx === 2 && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#1A1E28] rounded-xl p-4 border border-white/[0.08]">
                <CreditCard className="w-4 h-4 text-[#A3A9B8] mb-2" strokeWidth={1.5} />
                <p className="text-xs font-medium text-white">Credit cards</p>
                <p className="text-xs text-[#A3A9B8] mt-1">Compare rewards &amp; fees</p>
              </div>
              <div className="bg-[#1A1E28] rounded-xl p-4 border border-white/[0.08]">
                <Landmark className="w-4 h-4 text-[#A3A9B8] mb-2" strokeWidth={1.5} />
                <p className="text-xs font-medium text-white">Retail loans</p>
                <p className="text-xs text-[#A3A9B8] mt-1">Personal, home &amp; business</p>
              </div>
              <div className="col-span-2 bg-[#1A1E28] rounded-xl p-3.5 border border-white/[0.08] flex items-center gap-2.5 text-xs text-[#EEF0F5]">
                <SlidersHorizontal className="w-4 h-4 text-[#4CC38A] shrink-0" strokeWidth={1.5} />
                <span>Pair comparison with exact EMI breakdown</span>
              </div>
            </div>
          )}

          {activeIdx === 3 && (
            <div className="space-y-3">
              <div className="bg-[#1A1E28] rounded-xl p-4 border border-white/[0.08] flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#A3A9B8]">Sample quote reference</p>
                  <p className="text-base font-mono font-medium text-white tabular-nums mt-0.5">
                    CHC-90412
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#0968D5] text-white">
                  Under review
                </span>
              </div>
              <div className="bg-[#1A1E28] rounded-xl p-4 border border-white/[0.08] flex items-start gap-3">
                <FileSearch className="w-4 h-4 text-[#A3A9B8] shrink-0 mt-0.5" strokeWidth={1.5} />
                <p className="text-xs text-[#A3A9B8] leading-relaxed">
                  Review eligible limits, processing fee terms, and track submitted leads inside your dashboard.
                </p>
              </div>
            </div>
          )}

          {activeIdx === 4 && (
            <div className="space-y-3">
              <div className="bg-[#1A1E28] rounded-xl p-4 border border-white/[0.08] flex items-start gap-3">
                <Wrench className="w-4 h-4 text-[#A3A9B8] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="text-xs font-medium text-white">ScoreFix &amp; support center</p>
                  <p className="text-xs text-[#A3A9B8] mt-1">
                    Track open report issues, submit support queries, and manage Finvu consents.
                  </p>
                </div>
              </div>
              <div className="bg-[#1A1E28] rounded-xl p-3.5 border border-white/[0.08] text-xs text-[#A3A9B8]">
                Finvu Account Aggregator · Pause or revoke data consent anytime
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 pt-3 border-t border-white/[0.08] text-xs text-[#9CA3AF]">
        Illustrative sample preview · Sign in for your live demo account
      </div>
    </div>
  );
}

function StoryStageCard({
  stage,
  index,
  isActive,
  onActivate,
}: {
  stage: StoryStage;
  index: number;
  isActive: boolean;
  onActivate: (idx: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });

  useEffect(() => {
    if (inView) {
      onActivate(index);
    }
  }, [inView, index, onActivate]);

  return (
    <div
      ref={ref}
      onMouseEnter={() => onActivate(index)}
      onClick={() => onActivate(index)}
      className={`rounded-xl p-5 border transition-colors duration-150 cursor-pointer ${
        isActive
          ? "bg-white border-[#0968D5]/45 shadow-[0_1px_3px_rgba(17,24,39,0.06)]"
          : "bg-white/75 border-slate-900/[0.08] hover:bg-white"
      }`}
    >
      <div className="flex items-center gap-3 mb-2">
        <span
          className={`w-8 h-8 rounded-lg text-xs font-mono font-medium flex items-center justify-center transition-colors ${
            isActive ? "bg-[#0968D5] text-white" : "bg-[#ECEFF4] text-[#111827]"
          }`}
        >
          {stage.step}
        </span>
        <div>
          <p className="text-xs font-medium text-[#0968D5]">
            {stage.phase} · {stage.subtitle}
          </p>
          <h3 className="text-base font-medium text-[#111827]">{stage.title}</h3>
        </div>
      </div>
      <p className="text-xs sm:text-sm text-[#4B5565] leading-relaxed">{stage.description}</p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {stage.highlights.map((h) => (
          <li key={h} className="flex items-center gap-1.5 text-xs text-[#111827]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" strokeWidth={1.5} />
            <span>{h}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function StickyCreditStory({
  heading = "Discover, understand, compare, apply, and manage",
  subheading = "Follow a five-step ledger built to keep your credit profile, comparison terms, applications, and consents organized.",
}: {
  heading?: string;
  subheading?: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <section id="credit-experience" className="py-16 lg:py-20 bg-[#F5F7FA] border-b border-slate-900/[0.08]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10">
          <span className="text-xs font-medium text-[#0968D5]">Credit health workflow</span>
          <h2 className="text-2xl sm:text-4xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
            {heading}
          </h2>
          <p className="text-sm sm:text-base text-[#4B5565] mt-2 leading-relaxed">
            {subheading}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <StageVisual activeIdx={activeIdx} />
          </div>

          <div className="lg:col-span-7 space-y-4">
            {STORY_STAGES.map((stage, idx) => (
              <StoryStageCard
                key={stage.step}
                stage={stage}
                index={idx}
                isActive={activeIdx === idx}
                onActivate={setActiveIdx}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
