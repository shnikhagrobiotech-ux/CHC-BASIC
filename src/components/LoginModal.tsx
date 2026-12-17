"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Smartphone, X, ArrowRight, CheckCircle2 } from "lucide-react";

export default function LoginModal({
  open,
  onClose,
  redirectTo = "/myaccount/dashboard",
}: {
  open: boolean;
  onClose: () => void;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [mobileNo, setMobileNo] = useState("");
  const [visitorId, setVisitorId] = useState("");
  const [otp, setOtp] = useState("");
  const [otpHint, setOtpHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/SSOSP/api/v1/customer/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobileNo }),
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        setError(data.statusMessage || "Failed to send OTP");
        return;
      }
      setVisitorId(data.response.visitorId);
      setOtpHint(data.response.otpPreview);
      setOtp(data.response.otpPreview);
      setStep("otp");
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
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
      if (!res.ok || !data.status) {
        setError(data.statusMessage || "OTP verification failed");
        return;
      }
      setStep("mobile");
      window.dispatchEvent(new Event("chc-auth-changed"));
      onClose();
      if (window.location.pathname === redirectTo) {
        router.refresh();
      } else {
        router.push(redirectTo);
        router.refresh();
      }
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0D14]/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-md w-full overflow-hidden shadow-[0_8px_24px_rgba(17,24,39,0.12)] border border-slate-900/[0.08] relative">
        <button
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer z-10 transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {/* Top Header */}
        <div className="bg-[#111827] text-white px-6 py-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 text-xs text-[#A3A9B8] mb-1">
            <ShieldCheck className="w-4 h-4 text-[#4CC38A]" strokeWidth={1.5} />
            <span>Credit Help Center SSO</span>
          </div>
          <h2 className="text-xl font-medium">
            {step === "mobile" ? "Sign in to MyAccount" : "Verify 4-digit OTP"}
          </h2>
          <p className="text-xs text-[#A3A9B8] mt-1">
            Access your multi-bureau credit score, offers, and Finvu accounts
          </p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {step === "mobile" ? (
            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#052F5F] mb-1.5">
                  Mobile Number
                </label>
                <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden focus-within:border-[#0066FF] focus-within:ring-2 focus-within:ring-[#0066FF]/15">
                  <span className="px-3 py-2.5 bg-slate-50 text-sm font-semibold text-slate-600 border-r border-slate-200">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobileNo}
                    onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 10-digit mobile number"
                    className="flex-1 px-3 py-2.5 text-sm outline-none font-medium"
                    required
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#F2F7FF] border border-blue-100 p-3 flex items-start gap-2.5 text-xs text-[#052F5F]">
                <Smartphone className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" />
                <span>
                  Local demo OTP verification. Enter a 10-digit mobile number to generate a simulated session OTP.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading || mobileNo.length !== 10}
                className="w-full py-2.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{loading ? "Sending OTP..." : "Proceed with OTP"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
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
                  className="w-full px-4 py-3 text-center tracking-[0.6em] text-lg font-bold border border-slate-300 rounded-xl focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/15 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep("mobile")}
                  className="text-slate-500 hover:text-[#0066FF] cursor-pointer"
                >
                  ← Change Mobile Number
                </button>
                <button
                  type="button"
                  onClick={sendOtp}
                  className="text-[#0066FF] font-semibold hover:underline cursor-pointer"
                >
                  Resend OTP
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 4}
                className="w-full py-2.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white font-medium text-sm transition-colors cursor-pointer"
              >
                {loading ? "Verifying..." : "Verify & Open MyAccount"}
              </button>
            </form>
          )}

          <div className="mt-5 pt-3.5 border-t border-slate-100 text-center text-xs text-slate-500">
            New to Credit Help Center?{" "}
            <Link
              href="/signup"
              onClick={onClose}
              className="text-[#0066FF] font-semibold hover:underline"
            >
              Create Free Account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
