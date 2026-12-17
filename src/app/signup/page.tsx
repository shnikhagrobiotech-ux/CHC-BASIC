"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Mail, ShieldCheck, User } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginModal from "@/components/LoginModal";

export default function CustomerSignupPage() {
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useState(false);
  const [step, setStep] = useState<"details" | "otp">("details");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Gurugram");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/customer/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (d?.response) {
          setGoogleEnabled(Boolean(d.response.googleEnabled));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/email/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Unable to send verification code.");
        return;
      }
      setCooldown(Number(data.response?.cooldownSeconds ?? 60));
      setStep("otp");
    } catch {
      setError("Network error while sending verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/email/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, fullName, city }),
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

      <main className="max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 flex-1">
        <div className="grid md:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="md:col-span-5 bg-[#11141C] border border-white/10 text-[#EEF0F5] rounded-2xl p-6 sm:p-7 space-y-4">
            <span className="text-xs font-mono text-[#A3A9B8] block">
              Passwordless access · Free
            </span>
            <h1 className="text-2xl sm:text-[28px] font-medium leading-tight tracking-[-0.02em] text-white">
              Create your Credit Help Center account
            </h1>
            <p className="text-xs sm:text-sm text-[#A3A9B8] leading-relaxed">
              Sign up with your verified email address or Google account to track your enquiries, view advisor status updates, and raise support tickets.
            </p>
            <ul className="space-y-2.5 text-xs text-[#E5E7EB] pt-3 border-t border-white/10">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4CC38A] shrink-0" />
                <span>No PAN, Aadhaar, or bank documents required</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4CC38A] shrink-0" />
                <span>Track callback enquiries and support replies</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#4CC38A] shrink-0" />
                <span>Manage communication preferences anytime</span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-medium text-[#111827]">
                  {step === "details" ? "Register with Email OTP" : "Verify your email code"}
                </h2>
                <p className="text-xs text-[#525B6C] mt-0.5">
                  Already registered?{" "}
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className="text-[#0968D5] font-medium hover:underline cursor-pointer"
                  >
                    Sign in here
                  </button>
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#15803D]" />
            </div>

            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/25 text-[#DC2626] text-xs font-medium">
                {error}
              </div>
            )}

            {step === "details" ? (
              <form onSubmit={handleSendOtp} className="space-y-4 text-xs">
                <div>
                  <label className="block font-medium text-[#111827] mb-1">Full name</label>
                  <div className="flex items-center border border-slate-900/[0.14] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                    <User className="w-4 h-4 text-[#525B6C] mr-2 shrink-0" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Verma"
                      className="flex-1 text-sm text-[#111827] outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-[#111827] mb-1">Email address</label>
                  <div className="flex items-center border border-slate-900/[0.14] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                    <Mail className="w-4 h-4 text-[#525B6C] mr-2 shrink-0" />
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

                <div>
                  <label className="block font-medium text-[#111827] mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Gurugram"
                    className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] text-sm text-[#111827] outline-none focus:border-[#0968D5]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{loading ? "Sending OTP..." : "Continue with Email OTP"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {googleEnabled && (
                  <a
                    href="/api/customer/auth/google/start?redirect=/myaccount/dashboard"
                    className="w-full h-10 rounded-lg border border-slate-900/[0.14] hover:bg-[#F5F7FA] text-[#111827] font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Continue with Google</span>
                  </a>
                )}

                <p className="text-[11px] text-[#525B6C] text-center pt-2">
                  Just need a quick callback?{" "}
                  <Link href="/enquiry" className="text-[#0968D5] hover:underline">
                    Submit a public enquiry without registering
                  </Link>
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
                <div className="bg-[#F5F7FA] px-3.5 py-2.5 rounded-lg border border-slate-900/[0.08] text-[#4B5565]">
                  Enter the 6-digit code sent to <strong className="text-[#111827]">{email}</strong>
                </div>

                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit OTP"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-900/[0.14] text-sm font-mono tracking-widest text-[#111827] outline-none focus:border-[#0968D5]"
                  required
                />

                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full h-10 rounded-lg bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{loading ? "Creating account..." : "Verify & Open Portal"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep("details")}
                    className="text-[#525B6C] hover:text-[#111827] cursor-pointer"
                  >
                    Edit details
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => handleSendOtp()}
                    className="text-[#0968D5] disabled:text-[#9CA3AF] font-medium cursor-pointer"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
