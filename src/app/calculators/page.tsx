"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";

function SliderField({
  label,
  value,
  min,
  max,
  step,
  prefix,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between items-center text-sm font-medium text-[#111827] mb-2">
        <span>{label}</span>
        <div className="flex items-center gap-1 bg-[#F5F7FA] border border-slate-900/[0.12] rounded-lg px-2.5 py-1 focus-within:border-[#0968D5]">
          {prefix && <span className="text-xs text-[#525B6C]">{prefix}</span>}
          <input
            aria-label={`${label} input`}
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              onChange(Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : min);
            }}
            className="w-24 bg-transparent text-right text-sm font-medium text-[#111827] tabular-nums outline-none"
          />
          {suffix && <span className="text-xs text-[#525B6C]">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full chc-slider"
      />
    </div>
  );
}

export default function CalculatorsPage() {
  const [tab, setTab] = useState<"emi" | "sip" | "fd">("emi");

  // EMI state
  const [loanAmt, setLoanAmt] = useState(800000);
  const [loanRate, setLoanRate] = useState(10.5);
  const [loanYears, setLoanYears] = useState(4);

  // SIP state
  const [sipMonthly, setSipMonthly] = useState(10000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(10);

  // FD state
  const [fdPrincipal, setFdPrincipal] = useState(200000);
  const [fdRate, setFdRate] = useState(7.4);
  const [fdYears, setFdYears] = useState(3);

  // EMI math
  const r = loanRate / 12 / 100;
  const n = loanYears * 12;
  const emi = Math.round(
    r === 0 ? loanAmt / n : (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
  );
  const totalPayable = emi * n;
  const totalInterest = totalPayable - loanAmt;

  // SIP math
  const sr = sipRate / 12 / 100;
  const sn = sipYears * 12;
  const sipValue = Math.round(sipMonthly * ((Math.pow(1 + sr, sn) - 1) / sr) * (1 + sr));
  const sipInvested = sipMonthly * sn;

  // FD math (quarterly compounding)
  const fdMaturity = Math.round(fdPrincipal * Math.pow(1 + fdRate / 400, 4 * fdYears));
  const fdInterest = fdMaturity - fdPrincipal;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar />

      <main className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 py-10 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#0968D5]">Planning tools</p>
            <h1 className="text-2xl sm:text-3xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
              Credit Help Center calculators
            </h1>
          </div>
          <Link
            href="/myaccount/dashboard"
            className="text-xs font-medium px-4 py-2 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white transition-colors"
          >
            Check matched offers →
          </Link>
        </div>

        {/* Tabs */}
        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-900/[0.08] mb-6">
          {[
            { id: "emi" as const, label: "Loan EMI calculator" },
            { id: "sip" as const, label: "Mutual fund SIP" },
            { id: "fd" as const, label: "Fixed deposit (FD)" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? "bg-[#111827] text-white"
                  : "text-[#4B5565] hover:text-[#111827]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "emi" && (
          <div className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 grid md:grid-cols-2 gap-8 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
            <div className="space-y-6">
              <SliderField
                label="Loan amount"
                prefix="₹"
                value={loanAmt}
                min={50000}
                max={10000000}
                step={50000}
                onChange={setLoanAmt}
              />
              <SliderField
                label="Interest rate (% p.a.)"
                suffix="%"
                value={loanRate}
                min={0}
                max={22}
                step={0.25}
                onChange={setLoanRate}
              />
              <SliderField
                label="Loan tenure"
                suffix="Yrs"
                value={loanYears}
                min={1}
                max={30}
                step={1}
                onChange={setLoanYears}
              />
            </div>

            <div className="rounded-xl bg-[#F5F7FA] border border-slate-900/[0.08] p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#525B6C]">Monthly EMI</p>
                <p className="text-4xl font-medium text-[#111827] tabular-nums mt-1">
                  ₹{emi.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="space-y-2.5 text-sm pt-6 border-t border-slate-900/[0.08] mt-6 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4B5565]">Principal amount</span>
                  <span className="font-medium text-[#111827]">₹{loanAmt.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5565]">Total interest payable</span>
                  <span className="font-medium text-[#4B5565]">
                    ₹{totalInterest.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-base font-medium text-[#111827] pt-2 border-t border-slate-900/[0.08]">
                  <span>Total amount payable</span>
                  <span>₹{totalPayable.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "sip" && (
          <div className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 grid md:grid-cols-2 gap-8 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
            <div className="space-y-6">
              <SliderField
                label="Monthly SIP investment"
                prefix="₹"
                value={sipMonthly}
                min={500}
                max={200000}
                step={500}
                onChange={setSipMonthly}
              />
              <SliderField
                label="Expected return (% p.a.)"
                suffix="%"
                value={sipRate}
                min={6}
                max={24}
                step={0.5}
                onChange={setSipRate}
              />
              <SliderField
                label="Duration"
                suffix="Yrs"
                value={sipYears}
                min={1}
                max={30}
                step={1}
                onChange={setSipYears}
              />
            </div>

            <div className="rounded-xl bg-[#F5F7FA] border border-slate-900/[0.08] p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#525B6C]">Projected corpus</p>
                <p className="text-4xl font-medium text-[#111827] tabular-nums mt-1">
                  ₹{sipValue.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="space-y-2.5 text-sm pt-6 border-t border-slate-900/[0.08] mt-6 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4B5565]">Total invested</span>
                  <span className="font-medium text-[#111827]">₹{sipInvested.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5565]">Estimated wealth gain</span>
                  <span className="font-medium text-[#15803D]">
                    ₹{(sipValue - sipInvested).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "fd" && (
          <div className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 grid md:grid-cols-2 gap-8 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
            <div className="space-y-6">
              <SliderField
                label="Deposit principal"
                prefix="₹"
                value={fdPrincipal}
                min={10000}
                max={5000000}
                step={10000}
                onChange={setFdPrincipal}
              />
              <SliderField
                label="FD interest rate (% p.a.)"
                suffix="%"
                value={fdRate}
                min={4}
                max={10}
                step={0.1}
                onChange={setFdRate}
              />
              <SliderField
                label="Tenure"
                suffix="Yrs"
                value={fdYears}
                min={1}
                max={10}
                step={1}
                onChange={setFdYears}
              />
            </div>

            <div className="rounded-xl bg-[#F5F7FA] border border-slate-900/[0.08] p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#525B6C]">Maturity value</p>
                <p className="text-4xl font-medium text-[#111827] tabular-nums mt-1">
                  ₹{fdMaturity.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="space-y-2.5 text-sm pt-6 border-t border-slate-900/[0.08] mt-6 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4B5565]">Principal</span>
                  <span className="font-medium text-[#111827]">₹{fdPrincipal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5565]">Total interest earned</span>
                  <span className="font-medium text-[#15803D]">
                    ₹{fdInterest.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
      <CustomerSupportWidget />
    </div>
  );
}
