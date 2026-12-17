"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, ShieldCheck, X } from "lucide-react";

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
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch("/api/customer/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (d?.response) {
          setGoogleEnabled(Boolean(d.response.googleEnabled));
        }
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!open) return null;

  const sendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/email/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        setError(data?.statusMessage || "Unable to send verification code.");
        return;
      }
      setNotice(data.response?.message || "Verification code sent.");
      setCooldown(Number(data.response?.cooldownSeconds ?? 60));
      setStep("otp");
    } catch {
      setError("Network error while sending verification code.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/email/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok || !data.status) {
        setError(data?.statusMessage || "OTP verification failed.");
        return;
      }
      setStep("email");
      setOtp("");
      window.dispatchEvent(new Event("chc-auth-changed"));
      onClose();
      if (window.location.pathname === redirectTo) {
        router.refresh();
      } else {
        router.push(redirectTo);
        router.refresh();
      }
    } catch {
      setError("Network error while verifying code.");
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

        <div className="bg-[#111827] text-white px-6 py-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 text-xs text-[#A3A9B8] mb-1">
            <ShieldCheck className="w-4 h-4 text-[#4CC38A]" strokeWidth={1.5} />
            <span>Credit Help Center Portal</span>
          </div>
          <h3 className="text-lg font-medium text-white">
            {step === "email" ? "Sign in with Email or Google" : "Enter 6-digit email code"}
          </h3>
          <p className="text-xs text-[#A3A9B8] mt-1">
            View your submitted enquiries, status updates, and support requests
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-[#FEF2F2] border border-[#DC2626]/25 text-[#DC2626] text-xs px-3 py-2 rounded-lg font-medium">
              {error}
            </div>
          )}
          {notice && (
            <div className="bg-[#ECFDF5] border border-[#15803D]/25 text-[#15803D] text-xs px-3 py-2 rounded-lg font-medium">
              {notice}
            </div>
          )}

          {step === "email" ? (
            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Email address
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <Mail className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 text-sm text-[#111827] outline-none"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{loading ? "Sending code..." : "Send 6-digit email OTP"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>

              {googleEnabled && (
                <a
                  href={`/api/customer/auth/google/start?redirect=${encodeURIComponent(redirectTo)}`}
                  className="w-full h-10 rounded-lg border border-slate-900/[0.15] hover:bg-[#F5F7FA] text-[#111827] font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Continue with Google</span>
                </a>
              )}
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              <div className="text-xs text-[#4B5565] bg-[#F5F7FA] px-3 py-2 rounded-lg border border-slate-900/[0.08]">
                Code sent to <strong className="text-[#111827]">{email}</strong>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  6-digit verification code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6 digits"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-900/[0.15] text-sm font-mono tracking-widest text-[#111827] outline-none focus:border-[#0968D5]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full h-10 rounded-lg bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{loading ? "Verifying..." : "Verify & Sign In"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtp("");
                    setError("");
                  }}
                  className="text-[#525B6C] hover:text-[#111827] cursor-pointer"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => sendOtp()}
                  className="text-[#0968D5] disabled:text-[#9CA3AF] font-medium cursor-pointer"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-[#525B6C] pt-2 border-t border-slate-900/[0.08]">
            New to Credit Help Center?{" "}
            <Link href="/signup" onClick={onClose} className="text-[#0968D5] font-medium hover:underline">
              Register with Email
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
