"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MOTION_DURATION, MOTION_EASE, VIEWPORT_ONCE } from "@/lib/motion";

export default function AdvancedEmiEstimator({
  onCheckEligibility,
  heading = "Instant EMI estimator",
  subheading = "Repayment modeling",
}: {
  onCheckEligibility?: () => void;
  heading?: string;
  subheading?: string;
}) {
  const [loanAmount, setLoanAmount] = useState(1000000);
  const [rate, setRate] = useState(10.5);
  const [tenureYears, setTenureYears] = useState(3);

  const clampedAmount = Math.min(5000000, Math.max(100000, loanAmount));
  const clampedRate = Math.min(24, Math.max(0, rate));
  const clampedYears = Math.min(10, Math.max(1, tenureYears));

  const tenureMonths = clampedYears * 12;
  const monthlyRate = clampedRate / 12 / 100;
  const emi = Math.round(
    monthlyRate === 0
      ? clampedAmount / tenureMonths
      : (clampedAmount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
          (Math.pow(1 + monthlyRate, tenureMonths) - 1)
  );
  const totalPayable = emi * tenureMonths;
  const totalInterest = Math.max(0, totalPayable - clampedAmount);

  const donutCircumference = 301.59;
  const principalRatio = totalPayable > 0 ? clampedAmount / totalPayable : 0.85;
  const donutOffset = (donutCircumference * (1 - principalRatio)).toFixed(2);

  return (
    <section
      id="emi-estimator"
      className="py-16 lg:py-20 bg-white border-b border-slate-900/[0.08]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: MOTION_DURATION.reveal, ease: MOTION_EASE.standard }}
          className="flex flex-wrap items-end justify-between gap-4 mb-8"
        >
          <div>
            <span className="text-xs font-medium text-[#0968D5]">{subheading}</span>
            <h2 className="text-2xl sm:text-4xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
              {heading}
            </h2>
          </div>
          <Link
            href="/calculators"
            className="text-xs font-medium px-4 py-2 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.08] text-[#111827] hover:bg-[#ECEFF4] transition-colors"
          >
            Open EMI, SIP &amp; FD calculators →
          </Link>
        </motion.div>

        <div className="bg-[#F5F7FA] border border-slate-900/[0.08] rounded-2xl p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Input Panel (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <label htmlFor="loan-amount" className="text-sm font-medium text-[#111827]">
                    Loan amount (₹)
                  </label>
                  <div className="flex items-center gap-1.5 bg-white border border-slate-900/[0.12] rounded-lg px-3 py-1.5 focus-within:border-[#0968D5]">
                    <span className="text-xs text-[#525B6C]">₹</span>
                    <input
                      aria-label="Loan Amount numeric input"
                      type="number"
                      min={100000}
                      max={5000000}
                      step={50000}
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(Number(e.target.value) || 100000)}
                      className="w-24 bg-transparent text-right text-sm font-medium text-[#111827] tabular-nums outline-none"
                    />
                  </div>
                </div>
                <input
                  id="loan-amount"
                  type="range"
                  min={100000}
                  max={5000000}
                  step={50000}
                  value={clampedAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full chc-slider"
                />
                <div className="flex justify-between text-xs text-[#525B6C] mt-1.5 tabular-nums">
                  <span>₹1 Lakh</span>
                  <span>₹50 Lakhs</span>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <label htmlFor="interest-rate" className="text-sm font-medium text-[#111827]">
                    Interest rate (% p.a.)
                  </label>
                  <div className="flex items-center gap-1 bg-white border border-slate-900/[0.12] rounded-lg px-3 py-1.5 focus-within:border-[#0968D5]">
                    <input
                      aria-label="Interest Rate numeric input"
                      type="number"
                      min={0}
                      max={24}
                      step={0.25}
                      value={rate}
                      onChange={(e) => setRate(Math.max(0, Number(e.target.value) || 0))}
                      className="w-14 bg-transparent text-right text-sm font-medium text-[#111827] tabular-nums outline-none"
                    />
                    <span className="text-xs text-[#525B6C]">%</span>
                  </div>
                </div>
                <input
                  id="interest-rate"
                  type="range"
                  min={0}
                  max={24}
                  step={0.25}
                  value={clampedRate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full chc-slider"
                />
                <div className="flex justify-between text-xs text-[#525B6C] mt-1.5 tabular-nums">
                  <span>0%</span>
                  <span>24%</span>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <label htmlFor="loan-tenure" className="text-sm font-medium text-[#111827]">
                    Loan tenure (Years)
                  </label>
                  <div className="flex items-center gap-1.5 bg-white border border-slate-900/[0.12] rounded-lg px-3 py-1.5 focus-within:border-[#0968D5]">
                    <input
                      aria-label="Loan Tenure numeric input"
                      type="number"
                      min={1}
                      max={10}
                      step={1}
                      value={tenureYears}
                      onChange={(e) => setTenureYears(Number(e.target.value) || 1)}
                      className="w-10 bg-transparent text-right text-sm font-medium text-[#111827] tabular-nums outline-none"
                    />
                    <span className="text-xs text-[#525B6C]">
                      {clampedYears === 1 ? "Year" : "Years"}
                    </span>
                  </div>
                </div>
                <input
                  id="loan-tenure"
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={clampedYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full chc-slider"
                />
                <div className="flex justify-between text-xs text-[#525B6C] mt-1.5 tabular-nums">
                  <span>1 Year</span>
                  <span>10 Years</span>
                </div>
              </div>

              <p className="text-xs text-[#525B6C]">
                Standard reducing-balance formula estimate; excludes processing fees or taxes.
              </p>
            </div>

            {/* Result Panel (5 cols) */}
            <div className="lg:col-span-5 bg-white border border-slate-900/[0.08] rounded-xl p-6 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <span className="text-xs text-[#525B6C]">Estimated monthly EMI</span>
                  <div className="text-4xl sm:text-[42px] font-medium text-[#111827] tabular-nums tracking-tight leading-tight mt-1">
                    ₹{emi.toLocaleString("en-IN")}
                  </div>
                </div>

                {/* Single-accent Donut (Principal in Cobalt vs Interest in Neutral Slate) */}
                <div className="relative w-28 h-28 shrink-0 mx-auto sm:mx-0">
                  <svg
                    className="w-full h-full -rotate-90"
                    viewBox="0 0 120 120"
                    role="img"
                    aria-label={`Repayment split donut: Principal ${Math.round(principalRatio * 100)}%, Interest ${Math.round((1 - principalRatio) * 100)}%`}
                  >
                    <circle cx="60" cy="60" fill="none" r="48" stroke="#CBD5E1" strokeWidth="12" />
                    <circle
                      className="transition-[stroke-dashoffset] duration-300"
                      cx="60"
                      cy="60"
                      fill="none"
                      r="48"
                      stroke="#0968D5"
                      strokeDasharray={donutCircumference}
                      strokeDashoffset={donutOffset}
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-xs font-medium text-[#111827] tabular-nums">
                      {Math.round(principalRatio * 100)}%
                    </span>
                    <span className="text-[11px] text-[#525B6C]">Principal</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-900/[0.08] text-xs">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0968D5]" />
                    <span className="text-[#4B5565]">Principal amount</span>
                  </div>
                  <span className="font-medium text-[#111827] tabular-nums">
                    ₹{clampedAmount.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1]" />
                    <span className="text-[#4B5565]">Total interest</span>
                  </div>
                  <span className="font-medium text-[#4B5565] tabular-nums">
                    ₹{totalInterest.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-slate-900/[0.08]">
                  <span className="font-medium text-[#111827]">Total repayment</span>
                  <span className="text-sm font-medium text-[#111827] tabular-nums">
                    ₹{totalPayable.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {onCheckEligibility ? (
                <button
                  type="button"
                  onClick={onCheckEligibility}
                  className="mt-6 w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-sm font-medium transition-[background-color,transform] duration-150 active:scale-[0.985] cursor-pointer"
                >
                  <span>Get Financial Assistance</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              ) : (
                <Link
                  href="/enquiry"
                  className="mt-6 w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-sm font-medium transition-[background-color,transform] duration-150 active:scale-[0.985]"
                >
                  <span>Get Financial Assistance</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
