"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginModal from "@/components/LoginModal";

export default function CustomerSignupPage() {
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useState(false);
  const [step, setStep] = useState<"details" | "otp">("details");

  // Registration fields
  const [fullName, setFullName] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [emailId, setEmailId] = useState("");
  const [panCard, setPanCard] = useState("");
  const [city, setCity] = useState("Gurugram");
  const [employmentTypeId, setEmploymentTypeId] = useState<"1" | "2" | "3">("1");
  const [monthlyIncome, setMonthlyIncome] = useState("85000");
  const [productInterest, setProductInterest] = useState("Free Credit Score Check");
  const [consent, setConsent] = useState(true);

  // OTP state
  const [visitorId, setVisitorId] = useState("");
  const [otp, setOtp] = useState("1234");
  const [otpHint, setOtpHint] = useState("1234");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/SSOSP/api/v1/customer/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobileNo,
          emailId,
          panCard,
          city,
          employmentTypeId,
          monthlyIncome: Number(monthlyIncome) || 75000,
          productInterest,
          consent,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Unable to complete sign up.");
        return;
      }
      setVisitorId(data.response.visitorId);
      setOtpHint(data.response.otpPreview);
      setOtp(data.response.otpPreview);
      setStep("otp");
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/SSOSP/api/v1/oauth/authorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId, otp }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "OTP verification failed.");
        return;
      }
      window.dispatchEvent(new Event("chc-auth-changed"));
      router.push("/myaccount/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar onOpenLogin={() => setLoginOpen(true)} />

      <main className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 py-8 lg:py-10 flex-1">
        <div className="grid md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Benefits Panel */}
          <div className="md:col-span-5 bg-[#11141C] border border-white/10 text-[#EEF0F5] rounded-2xl p-6 sm:p-7">
            <span className="text-xs font-mono text-[#A3A9B8] block mb-3">
              Soft pull · Zero score impact
            </span>

            <h1 className="text-2xl sm:text-[28px] font-medium leading-tight tracking-[-0.02em] text-white">
              Create your Credit Help Center account
            </h1>
            <p className="text-xs sm:text-sm text-[#A3A9B8] mt-2.5 leading-relaxed">
              Track your CIBIL, Experian, Equifax, and CRIF Highmark scores monthly, resolve credit report discrepancies, and compare matched card and loan options.
            </p>

            <div className="mt-6 space-y-4 text-xs sm:text-sm border-t border-white/[0.08] pt-5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#1A1E28] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#A3A9B8]">
                  <Award className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-medium text-white">Four-bureau credit monitoring</p>
                  <p className="text-xs text-[#A3A9B8] mt-0.5">
                    Score history and factor breakdown with zero hard enquiry
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#1A1E28] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#A3A9B8]">
                  <UserCheck className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-medium text-white">Matched card and loan quotes</p>
                  <p className="text-xs text-[#A3A9B8] mt-0.5">
                    Side-by-side comparison across eligible credit card and loan options
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#1A1E28] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#A3A9B8]">
                  <Lock className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-medium text-white">Consent-driven Finvu AA sync</p>
                  <p className="text-xs text-[#A3A9B8] mt-0.5">
                    Pause or revoke linked account permissions anytime
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sign Up Form Card */}
          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(17,24,39,0.05)] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-900/[0.08] mb-5">
              <div>
                <h2 className="text-lg font-medium text-[#111827]">
                  {step === "details" ? "Customer sign up" : "Verify mobile number"}
                </h2>
                <p className="text-xs text-[#525B6C] mt-0.5">
                  {step === "details"
                    ? "Enter your details to activate your MyAccount credit ledger"
                    : `Enter the 4-digit OTP sent to +91 ${mobileNo}`}
                </p>
              </div>
              <span className="text-xs font-mono text-[#525B6C]">
                Step {step === "details" ? "1 of 2" : "2 of 2"}
              </span>
            </div>

            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            {step === "details" ? (
              <form onSubmit={handleSignupSubmit} className="space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      Full Name (as per PAN)
                    </label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Verma"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0066FF] outline-none text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      Mobile Number
                    </label>
                    <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden focus-within:border-[#0066FF]">
                      <span className="px-3 py-2.5 bg-slate-50 text-sm font-semibold text-slate-600 border-r border-slate-200">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={mobileNo}
                        onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, ""))}
                        placeholder="10-digit mobile"
                        className="flex-1 px-3 py-2.5 text-sm outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={emailId}
                      onChange={(e) => setEmailId(e.target.value)}
                      placeholder="ananya@example.in"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0066FF] outline-none text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      PAN Card Number
                    </label>
                    <input
                      maxLength={10}
                      value={panCard}
                      onChange={(e) => setPanCard(e.target.value.toUpperCase())}
                      placeholder="AAAAA0000A"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0066FF] outline-none text-sm uppercase font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      City
                    </label>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Gurugram"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0066FF] outline-none text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      Employment Type
                    </label>
                    <select
                      value={employmentTypeId}
                      onChange={(e) =>
                        setEmploymentTypeId(e.target.value as "1" | "2" | "3")
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white outline-none text-sm"
                    >
                      <option value="1">Salaried</option>
                      <option value="2">Self-Employed Business</option>
                      <option value="3">Self-Employed Professional</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      Monthly Income (₹)
                    </label>
                    <input
                      type="number"
                      min={10000}
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0066FF] outline-none text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#052F5F] mb-1">
                      Looking For
                    </label>
                    <select
                      value={productInterest}
                      onChange={(e) => setProductInterest(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white outline-none text-sm"
                    >
                      <option>Free Credit Score Check</option>
                      <option>Credit Card</option>
                      <option>Personal Loan</option>
                      <option>Home Loan</option>
                      <option>Fix Credit Report Issues</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded accent-[#0066FF]"
                  />
                  <span className="text-[11px] text-slate-600 leading-relaxed">
                    I authorize Credit Help Center to fetch my multi-bureau credit report as a soft enquiry and agree to the Terms of Use &amp; Privacy Policy.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{loading ? "Creating account..." : "Continue & verify mobile"}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2.5 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Simulated OTP for <strong>+91 {mobileNo}</strong> is <strong>{otpHint}</strong>
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#052F5F] mb-1.5">
                    Enter 4-Digit OTP
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    className="w-full px-4 py-3 text-center tracking-[0.6em] text-lg font-bold border border-slate-300 rounded-xl focus:border-[#0066FF] outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length !== 4}
                  className="w-full py-3 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] disabled:opacity-50 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  {loading ? "Verifying..." : "Verify OTP & Open MyAccount"}
                </button>

                <button
                  type="button"
                  onClick={() => setStep("details")}
                  className="w-full text-xs text-slate-500 hover:text-[#0066FF] cursor-pointer"
                >
                  ← Edit Registration Details
                </button>
              </form>
            )}

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Already registered?
              </span>
              <Link href="/login" className="font-semibold text-[#0066FF] hover:underline">
                Sign In with OTP →
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
