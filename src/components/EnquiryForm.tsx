"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { trackChcEvent } from "@/lib/analytics";

const DEFAULT_SERVICES = [
  "Personal Loan",
  "Home Loan",
  "Business Loan",
  "Credit Cards",
  "Credit Score",
  "Credit Improvement",
];

export default function EnquiryForm({
  defaultService = "Personal Loan",
  source = "Website Enquiry Form",
  serviceOptions = DEFAULT_SERVICES,
  compact = false,
}: {
  defaultService?: string;
  source?: string;
  serviceOptions?: string[];
  compact?: boolean;
}) {
  const [fullName, setFullName] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [interestedService, setInterestedService] = useState(defaultService);
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [promoConsent, setPromoConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  const options = serviceOptions.includes(interestedService)
    ? serviceOptions
    : [interestedService, ...serviceOptions];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const searchParams =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobileNo,
          email,
          city,
          panNumber,
          aadhaarNumber,
          interestedService,
          message,
          consent,
          promoConsent,
          consentPolicyVersion: "v1.0-2026-12",
          source: typeof window !== "undefined" ? window.location.pathname || source : source,
          referrer: typeof document !== "undefined" ? document.referrer : "",
          utmSource: searchParams?.get("utm_source") ?? "",
          utmMedium: searchParams?.get("utm_medium") ?? "",
          utmCampaign: searchParams?.get("utm_campaign") ?? "",
          utmTerm: searchParams?.get("utm_term") ?? "",
          utmContent: searchParams?.get("utm_content") ?? "",
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Unable to submit enquiry.");
        return;
      }
      setSubmittedRef(data.response.enquiry.referenceNo);
      trackChcEvent("enquiry_submitted", { service: interestedService, source });
      setFullName("");
      setMobileNo("");
      setEmail("");
      setCity("");
      setPanNumber("");
      setAadhaarNumber("");
      setMessage("");
      setConsent(false);
      setPromoConsent(false);
    } catch {
      setError("Network error while submitting enquiry.");
    } finally {
      setLoading(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="bg-[#ECFDF5] border border-[#15803D]/25 rounded-xl p-6 text-center">
        <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto mb-2" strokeWidth={1.5} />
        <p className="text-base font-medium text-[#111827]">Enquiry received</p>
        <p className="text-xs text-[#4B5565] mt-1">
          Reference: <span className="font-mono font-medium text-[#111827]">{submittedRef}</span> ·
          Our advisory team will contact you during business hours.
        </p>
        <button
          type="button"
          onClick={() => setSubmittedRef("")}
          className="mt-4 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-medium cursor-pointer hover:bg-[#1F2937] transition-colors"
        >
          Submit another enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/25 text-[#DC2626] text-xs font-medium">
          {error}
        </div>
      )}

      <div className={`grid ${compact ? "grid-cols-1" : "sm:grid-cols-2"} gap-3.5 text-xs`}>
        <div>
          <label className="block font-medium text-[#111827] mb-1">Full name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Ananya Verma"
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm text-[#111827] outline-none focus:border-[#0968D5]"
            required
          />
        </div>

        <div>
          <label className="block font-medium text-[#111827] mb-1">Mobile number</label>
          <div className="flex items-center border border-slate-900/[0.14] rounded-lg bg-white overflow-hidden focus-within:border-[#0968D5]">
            <span className="px-2.5 py-2 bg-[#F5F7FA] text-xs font-medium text-[#525B6C] border-r border-slate-900/[0.08]">
              +91
            </span>
            <input
              type="tel"
              maxLength={10}
              value={mobileNo}
              onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, ""))}
              placeholder="10-digit mobile"
              className="flex-1 px-3 py-2 text-sm text-[#111827] outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="block font-medium text-[#111827] mb-1">
            Email address <span className="text-[#525B6C] font-normal">(optional)</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.in"
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm text-[#111827] outline-none focus:border-[#0968D5]"
          />
        </div>

        <div>
          <label className="block font-medium text-[#111827] mb-1">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Mumbai, Delhi, Bengaluru"
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm text-[#111827] outline-none focus:border-[#0968D5]"
            required
          />
        </div>

        <div>
          <label className="block font-medium text-[#111827] mb-1">PAN card number</label>
          <input
            type="text"
            maxLength={10}
            value={panNumber}
            onChange={(e) =>
              setPanNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
            }
            placeholder="e.g. ABCDE1234F"
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm font-mono text-[#111827] outline-none focus:border-[#0968D5]"
            required
          />
        </div>

        <div>
          <label className="block font-medium text-[#111827] mb-1">Aadhaar card number</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={aadhaarNumber}
            onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ""))}
            placeholder="12-digit Aadhaar number"
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm font-mono text-[#111827] outline-none focus:border-[#0968D5]"
            required
          />
        </div>

        <div className={compact ? "" : "sm:col-span-2"}>
          <label className="block font-medium text-[#111827] mb-1">Interested service</label>
          <select
            value={interestedService}
            onChange={(e) => setInterestedService(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm text-[#111827] outline-none focus:border-[#0968D5]"
          >
            {options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className={compact ? "" : "sm:col-span-2"}>
          <label className="block font-medium text-[#111827] mb-1">
            Message <span className="text-[#525B6C] font-normal">(optional)</span>
          </label>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share preferred loan tenure, amount estimate, or question (do not share bank statements)"
            className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] bg-white text-sm text-[#111827] outline-none focus:border-[#0968D5]"
          />
        </div>
      </div>

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="chc_website_trap">Website</label>
        <input
          id="chc_website_trap"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.08] cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 rounded accent-[#0968D5]"
            required
          />
          <span className="text-xs text-[#4B5565] leading-relaxed">
            I authorize Credit Help Center advisors to contact me via phone, WhatsApp, or email regarding this enquiry, in accordance with our{" "}
            <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#0968D5] underline font-medium">
              Privacy Policy
            </a>
            . No bank statements or credit reports are collected here.
          </span>
        </label>

        <label className="flex items-start gap-2.5 px-3 py-2 rounded-lg border border-slate-900/[0.06] cursor-pointer">
          <input
            type="checkbox"
            checked={promoConsent}
            onChange={(e) => setPromoConsent(e.target.checked)}
            className="mt-0.5 rounded accent-[#0968D5]"
          />
          <span className="text-xs text-[#525B6C] leading-relaxed">
            Optional: I also agree to receive educational updates and informational product newsletters from Credit Help Center.
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#525B6C]">
          <ShieldCheck className="w-4 h-4 text-[#15803D]" strokeWidth={1.5} />
          <span>No bank statements required</span>
        </span>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <span>{loading ? "Submitting..." : "Submit enquiry"}</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </form>
  );
}
