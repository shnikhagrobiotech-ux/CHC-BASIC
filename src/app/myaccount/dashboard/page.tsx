"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  RefreshCw,
  X,
} from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";
import ScoreInfoMeter from "@/components/ScoreInfoMeter";
import type {
  BureauReport,
  BureauType,
  CustomerProfile,
  LeadApplication,
  OfferItem,
} from "@/lib/types";

interface QuotePreview {
  partnerName: string;
  bannerTitle: string;
  eligibleAmount: string;
  rateOrFee: string;
  processingFee: string;
  estimatedEmi: string;
  approvalOdds: string;
}

export default function MyAccountDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [refreshingBureau, setRefreshingBureau] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [bureaus, setBureaus] = useState<Record<string, BureauReport>>({});
  const [activeBureau, setActiveBureau] = useState<BureauType>("CIBIL");
  const [blurScore, setBlurScore] = useState(false);
  const [scoreModalOpen, setScoreModalOpen] = useState(false);

  const [disputeIssues, setDisputeIssues] = useState<{
    count: number;
    eligible: boolean;
    items: { id: string; account: string; issue: string; impact: string }[];
  }>({ count: 0, eligible: false, items: [] });

  const [aaTotalBalance, setAaTotalBalance] = useState<number | null>(null);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [offerFilter, setOfferFilter] = useState<"ALL" | "PRE_APPROVED" | "CC" | "PL" | "OTHER">("ALL");
  const [leads, setLeads] = useState<LeadApplication[]>([]);

  // Quote & Apply modals
  const [selectedOffer, setSelectedOffer] = useState<OfferItem | null>(null);
  const [quoteData, setQuoteData] = useState<QuotePreview | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [applySuccess, setApplySuccess] = useState<LeadApplication | null>(null);
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/BSP/api/v1/bureauApplication/reportStatus", { method: "POST" }).then((r) => r.json()),
      fetch("/api/BSP/api/v2/offer/getOffers", { method: "POST" }).then((r) => r.json()),
      fetch("/api/BSP/api/v1/payment/customer/status").then((r) => r.json()),
      fetch("/api/MSP/api/v1/myAccount/transactions").then((r) => r.json()),
      fetch("/api/OVI/api/v1/FI/getAccountsDetail").then((r) => r.json()),
    ])
      .then(([reportRes, offersRes, statusRes, txRes, aaRes]) => {
        if (cancelled) return;
        if (reportRes?.status && reportRes.response) {
          setCustomer(reportRes.response.customerProfile);
          const mapped: Record<string, BureauReport> = {};
          for (const item of reportRes.response.bureauList ?? []) {
            const cur = item.response?.creditReportInformation?.score?.current;
            mapped[item.creditBureauType] = {
              creditBureauType: item.creditBureauType,
              status: item.status,
              score: cur?.score ?? 0,
              previousScore: cur?.previousScore ?? 0,
              scoreBand: cur?.scoreBand ?? "Good",
              reportRefreshDate: cur?.reportRefreshDate ?? "Today",
              nextReportDate: cur?.nextReportDate ?? "Next month",
              isValidScore: Boolean(cur?.isValidScore),
              factors: item.response?.creditReportInformation?.factors ?? [],
              history: item.response?.creditReportInformation?.history ?? [],
            };
          }
          setBureaus(mapped);
        }
        if (offersRes?.status) {
          setOffers(offersRes.response?.crosssellable?.products?.offers ?? []);
        }
        if (statusRes?.status && statusRes.response?.DISPUTE_ISSUES) {
          setDisputeIssues(statusRes.response.DISPUTE_ISSUES);
        }
        if (txRes?.status) {
          setLeads(txRes.response?.leads ?? []);
        }
        if (aaRes?.status && typeof aaRes.response?.totalBalance === "number") {
          setAaTotalBalance(aaRes.response.totalBalance);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefreshScore = async () => {
    setRefreshingBureau(true);
    try {
      const res = await fetch("/api/BSP/api/v1/bureauApplication/getBureauScore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bureau: activeBureau }),
      });
      const data = await res.json();
      if (data?.status && data.response) {
        setBureaus((prev) => ({
          ...prev,
          [activeBureau]: {
            ...prev[activeBureau],
            score: data.response.score,
            previousScore: data.response.previousScore,
            scoreBand: data.response.scoreBand,
            reportRefreshDate: data.response.reportRefreshDate,
          },
        }));
      }
    } finally {
      setRefreshingBureau(false);
    }
  };

  const handleFetchQuote = async (offer: OfferItem) => {
    setSelectedOffer(offer);
    setQuoteData(null);
    setApplySuccess(null);
    setQuoteLoading(true);
    try {
      const res = await fetch("/api/BSP/api/v1/offer/fetchQuotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: offer.offerId }),
      });
      const data = await res.json();
      if (data?.status && data.response?.quoteList?.[0]) {
        setQuoteData(data.response.quoteList[0]);
      }
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleApplyOffer = async (offer: OfferItem) => {
    setQuoteLoading(true);
    try {
      const res = await fetch("/api/BSP/api/v1/partner/quoteApply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: offer.offerId }),
      });
      const data = await res.json();
      if (data?.status && data.response?.lead) {
        const created: LeadApplication = data.response.lead;
        setApplySuccess(created);
        setLeads((prev) => [created, ...prev]);
      }
    } finally {
      setQuoteLoading(false);
    }
  };

  const currentBureau = bureaus[activeBureau];
  const filteredOffers = offers.filter((o) => {
    if (offerFilter === "ALL") return true;
    if (offerFilter === "PRE_APPROVED") return o.isPreApprovedOffer;
    if (offerFilter === "CC") return o.productType === "CC" || o.productType === "STEPUPCARD";
    if (offerFilter === "PL") return o.productType === "PL";
    return o.productType !== "CC" && o.productType !== "PL" && o.productType !== "STEPUPCARD";
  });

  if (loading) {
    return (
      <MyAccountShell>
        <div className="space-y-4">
          <div className="h-56 bg-[#ECEFF4] rounded-xl border border-slate-900/[0.08]" />
          <div className="h-32 bg-[#ECEFF4] rounded-xl border border-slate-900/[0.08]" />
          <div className="h-64 bg-[#ECEFF4] rounded-xl border border-slate-900/[0.08]" />
        </div>
      </MyAccountShell>
    );
  }

  const historyScores = currentBureau?.history?.map((h) => h.score) ?? [700, 800];
  const minHist = Math.min(...historyScores);
  const maxHist = Math.max(...historyScores);
  const histSpan = Math.max(20, maxHist - minHist);

  return (
    <MyAccountShell>
      <div className="space-y-6">
        {/* Context Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-medium text-[#111827] tracking-[-0.02em]">
              Credit profile · {customer?.firstName ?? "Account"}
            </h1>
            <p className="text-xs text-[#525B6C]">
              Multi-bureau monitor · Synced {currentBureau?.reportRefreshDate ?? "Today"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBlurScore((v) => !v)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-slate-900/[0.1] text-xs font-medium text-[#111827] hover:bg-[#ECEFF4] transition-colors cursor-pointer"
            >
              {blurScore ? (
                <Eye className="w-3.5 h-3.5 text-[#4B5565]" strokeWidth={1.5} />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-[#4B5565]" strokeWidth={1.5} />
              )}
              <span>{blurScore ? "Show score" : "Hide score"}</span>
            </button>
            <button
              onClick={handleRefreshScore}
              disabled={refreshingBureau}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshingBureau ? "pb-spin" : ""}`}
                strokeWidth={1.5}
              />
              <span>{refreshingBureau ? "Refreshing..." : "Refresh score"}</span>
            </button>
          </div>
        </div>

        {/* ScoreFix Dispute Strip */}
        {disputeIssues.eligible && disputeIssues.count > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#DC2626]/25 bg-[#FEF2F2]">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" strokeWidth={1.5} />
              <p className="text-xs sm:text-sm font-medium text-[#111827]">
                <span className="text-[#DC2626]">
                  {disputeIssues.count} credit report{" "}
                  {disputeIssues.count === 1 ? "issue" : "issues"}
                </span>{" "}
                flagged for review
              </p>
            </div>
            <button
              onClick={() => setDisputeModalOpen(true)}
              className="px-3 py-1.5 rounded-lg border border-[#DC2626]/25 bg-white text-[#DC2626] text-xs font-medium hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            >
              Fix now →
            </button>
          </div>
        )}

        {/* Credit Score Meter + Bureau Switcher Card */}
        <section className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] overflow-hidden">
          {/* Bureau Tabs */}
          <div className="border-b border-slate-900/[0.08] px-5 pt-2 flex flex-wrap gap-2">
            {(["CIBIL", "EXPERIAN", "EQUIFAX", "HIGHMARK"] as BureauType[]).map((b) => {
              const active = activeBureau === b;
              const bScore = bureaus[b]?.score;
              return (
                <button
                  key={b}
                  onClick={() => setActiveBureau(b)}
                  className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    active
                      ? "border-[#0968D5] text-[#0968D5]"
                      : "border-transparent text-[#525B6C] hover:text-[#111827]"
                  }`}
                >
                  <span>{b}</span>
                  {bScore ? (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? "text-[#0968D5]" : "text-[#525B6C]"
                      }`}
                    >
                      {blurScore ? "•••" : bScore}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="p-6 grid md:grid-cols-[232px_1fr] gap-6 items-center">
            {currentBureau && (
              <div className="flex flex-col items-center border-b md:border-b-0 md:border-r border-slate-900/[0.08] pb-5 md:pb-0 md:pr-6">
                <ScoreInfoMeter
                  score={currentBureau.score}
                  previousScore={currentBureau.previousScore}
                  scoreBand={currentBureau.scoreBand}
                  bureau={activeBureau}
                  blurred={blurScore}
                  onOpenModal={() => setScoreModalOpen(true)}
                />
                <p className="text-xs text-[#525B6C] mt-2">
                  Next refresh: <span className="font-medium text-[#111827]">{currentBureau.nextReportDate}</span>
                </p>
              </div>
            )}

            {/* Score Factors & Proportional 6-month Trend */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-medium text-[#111827]">
                    {activeBureau} credit health factors
                  </h2>
                  <p className="text-xs text-[#525B6C]">
                    Key drivers shaping your {activeBureau} score band
                  </p>
                </div>
                <button
                  onClick={() => setScoreModalOpen(true)}
                  className="text-xs font-medium text-[#0968D5] hover:underline cursor-pointer"
                >
                  View full report breakdown →
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {(currentBureau?.factors ?? []).slice(0, 4).map((f) => (
                  <div
                    key={f.key}
                    className="rounded-xl bg-[#F5F7FA] border border-slate-900/[0.06] p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs text-[#525B6C]">{f.label}</p>
                      <p className="text-sm font-medium text-[#111827] tabular-nums mt-0.5">{f.value}</p>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        f.status === "Excellent"
                          ? "text-[#15803D]"
                          : f.status === "Good"
                          ? "text-[#0968D5]"
                          : "text-[#D97706]"
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Proportional 6-month Trend Bars */}
              {currentBureau?.history && (
                <div className="pt-2">
                  <p className="text-xs font-medium text-[#4B5565] mb-2">
                    Six-month score trend
                  </p>
                  <div className="grid grid-cols-6 gap-2.5 items-end h-20 pt-2">
                    {currentBureau.history.map((pt, idx, arr) => {
                      const pct = 28 + Math.round(((pt.score - minHist) / histSpan) * 72);
                      const isLatest = idx === arr.length - 1;
                      return (
                        <div key={pt.month} className="flex flex-col items-center gap-1 h-full justify-end">
                          <span className="text-[11px] font-mono text-[#111827] tabular-nums">
                            {blurScore ? "•••" : pt.score}
                          </span>
                          <div className="w-full h-10 flex items-end">
                            <div
                              className={`w-full rounded-t transition-colors ${
                                isLatest ? "bg-[#0968D5]" : "bg-[#CBD5E1]"
                              }`}
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-[#525B6C]">{pt.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Summary Row: Finvu AA Linked Accounts + Active Applications */}
        <section className="grid md:grid-cols-2 gap-4">
          <Link
            href="/myaccount/linked-accounts"
            className="bg-white rounded-xl border border-slate-900/[0.08] hover:border-slate-900/[0.16] p-5 flex flex-col justify-between transition-colors shadow-[0_1px_2px_rgba(17,24,39,0.05)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#525B6C]">Finvu Account Aggregator</span>
              <Building2 className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
            </div>
            <p className="text-2xl font-medium text-[#111827] tabular-nums mt-2">
              {aaTotalBalance !== null
                ? `₹${aaTotalBalance.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
                : "Link banks"}
            </p>
            <p className="text-xs text-[#0968D5] font-medium mt-1">
              Manage linked bank consents →
            </p>
          </Link>

          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#525B6C]">Active applications</span>
              <FileCheck2 className="w-4 h-4 text-[#525B6C]" strokeWidth={1.5} />
            </div>
            <p className="text-2xl font-medium text-[#111827] tabular-nums mt-2">{leads.length}</p>
            <p className="text-xs text-[#525B6C] mt-1">
              Latest: {leads[0]?.bannerTitle ?? "None submitted"}
            </p>
          </div>
        </section>

        {/* Offers Section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium text-[#111827]">Matched offers</h2>
              <p className="text-xs text-[#525B6C]">
                Matched to your {activeBureau} score ({blurScore ? "•••" : currentBureau?.score})
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "ALL" as const, label: "All offers" },
                { id: "PRE_APPROVED" as const, label: "Pre-approved" },
                { id: "CC" as const, label: "Credit cards" },
                { id: "PL" as const, label: "Personal loans" },
                { id: "OTHER" as const, label: "Home loans" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setOfferFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    offerFilter === f.id
                      ? "bg-[#111827] text-white"
                      : "bg-white border border-slate-900/[0.08] text-[#4B5565] hover:text-[#111827]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredOffers.map((offer) => (
              <div
                key={offer.offerId}
                className="bg-white rounded-xl border border-slate-900/[0.08] p-5 relative flex flex-col justify-between shadow-[0_1px_2px_rgba(17,24,39,0.05)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[#525B6C]">
                      {offer.lenderName}
                    </span>
                    {offer.tag && (
                      <span className="text-[11px] font-medium text-[#0968D5]">
                        {offer.tag.tagText}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-medium text-[#111827] mt-2">
                    {offer.bannerTitle}
                  </h3>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs bg-[#F5F7FA] border border-slate-900/[0.06] rounded-lg p-3">
                    <div>
                      <p className="text-[11px] text-[#525B6C]">Limit / Amount</p>
                      <p className="font-medium text-[#111827] tabular-nums mt-0.5">
                        {offer.maxLimitOrAmount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#525B6C]">Rate / Fee</p>
                      <p className="font-medium text-[#111827] tabular-nums mt-0.5">
                        {offer.interestOrFee}
                      </p>
                    </div>
                  </div>

                  {offer.heroTag && (
                    <p className="mt-3 text-xs text-[#15803D] font-medium">
                      {offer.heroTag.text}
                    </p>
                  )}

                  <ul className="mt-3 space-y-1.5 text-xs text-[#4B5565]">
                    {offer.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" strokeWidth={1.5} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-900/[0.08] flex items-center">
                  <button
                    onClick={() => handleFetchQuote(offer)}
                    className="w-full h-9 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Check quote</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Submitted Applications / Leads */}
        {leads.length > 0 && (
          <section className="bg-white rounded-xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-5">
            <h3 className="text-sm font-medium text-[#111827] mb-3">
              Recent applications &amp; leads
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="text-[#525B6C] border-b border-slate-900/[0.08]">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Reference</th>
                    <th className="py-2 pr-4 font-medium">Product</th>
                    <th className="py-2 pr-4 font-medium">Lender</th>
                    <th className="py-2 pr-4 font-medium">Limit / Amount</th>
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/[0.06]">
                  {leads.map((l) => (
                    <tr key={l.leadId}>
                      <td className="py-2.5 pr-4 font-mono text-[#111827]">
                        {l.referenceNo}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[#111827]">{l.bannerTitle}</td>
                      <td className="py-2.5 pr-4 text-[#4B5565]">{l.lenderName}</td>
                      <td className="py-2.5 pr-4 font-medium text-[#111827]">{l.amountOrLimit}</td>
                      <td className="py-2.5 pr-4 text-[#525B6C]">{l.createdAt}</td>
                      <td className="py-2.5">
                        <span
                          className={`text-xs font-medium ${
                            l.status === "Approved"
                              ? "text-[#15803D]"
                              : l.status === "Rejected"
                              ? "text-[#DC2626]"
                              : l.status === "Docs Pending"
                              ? "text-[#D97706]"
                              : "text-[#0968D5]"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* Credit Score Modal */}
      {scoreModalOpen && currentBureau && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 relative shadow-2xl max-h-[85vh] overflow-y-auto">
            <button
              onClick={() => setScoreModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F]">
              {activeBureau} Credit Score Breakdown ({currentBureau.score})
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Band: <strong>{currentBureau.scoreBand}</strong> • Last refreshed{" "}
              {currentBureau.reportRefreshDate}
            </p>
            <div className="space-y-3">
              {currentBureau.factors.map((f) => (
                <div
                  key={f.key}
                  className="p-3.5 rounded-xl border border-slate-200 bg-[#FAFBFD]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#052F5F]">{f.label}</span>
                    <span className="text-xs font-semibold text-[#0066FF]">
                      {f.value} ({f.impact} Impact)
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{f.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dispute / ScoreFix Modal */}
      {disputeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setDisputeModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#052F5F]">ScoreFix Report Issues</h3>
            <div className="mt-4 space-y-3">
              {disputeIssues.items.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                  <p className="text-xs font-bold text-[#881111]">{item.account}</p>
                  <p className="text-xs text-slate-700 mt-1">{item.issue}</p>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-1.5">{item.impact}</p>
                </div>
              ))}
            </div>
            <Link
              href="/myaccount/support?tab=query"
              className="mt-5 block w-full text-center py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-semibold"
            >
              Raise Bureau Dispute Ticket →
            </Link>
          </div>
        </div>
      )}

      {/* Offer Quote & Apply Modal */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
            <button
              onClick={() => setSelectedOffer(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <span className="text-[11px] font-bold uppercase text-[#0066FF]">
              {selectedOffer.lenderName}
            </span>
            <h3 className="text-lg font-bold text-[#052F5F] mt-0.5">
              {selectedOffer.bannerTitle}
            </h3>

            {quoteLoading && !quoteData ? (
              <div className="py-8 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-[#0066FF] pb-spin" />
                <p className="text-xs text-slate-500 mt-3">Fetching personalized quote...</p>
              </div>
            ) : applySuccess ? (
              <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#111827]">Application submitted</p>
                <p className="text-xs text-emerald-800 mt-1">
                  Reference: <strong>{applySuccess.referenceNo}</strong> • Status:{" "}
                  <strong>{applySuccess.status}</strong>
                </p>
                <button
                  onClick={() => setSelectedOffer(null)}
                  className="mt-4 px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>
            ) : quoteData ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-[#F2F7FF] p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Eligible Limit / Amount</span>
                    <span className="font-bold text-[#052F5F]">{quoteData.eligibleAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Rate / Annual Fee</span>
                    <span className="font-bold text-[#052F5F]">{quoteData.rateOrFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Processing Fee</span>
                    <span className="font-semibold">{quoteData.processingFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Estimated EMI</span>
                    <span className="font-semibold">{quoteData.estimatedEmi}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Approval Chance</span>
                    <span className="font-bold text-emerald-700">{quoteData.approvalOdds}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleApplyOffer(selectedOffer)}
                  disabled={quoteLoading}
                  className="w-full py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold cursor-pointer"
                >
                  {quoteLoading ? "Submitting..." : "Confirm & Apply Now"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </MyAccountShell>
  );
}
