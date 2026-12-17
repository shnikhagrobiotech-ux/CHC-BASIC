"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, ShieldCheck, User } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupChecked, setSetupChecked] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/admin/auth/setup")
      .then((r) => r.json())
      .then((data) => {
        setNeedsSetup(Boolean(data?.response?.needsSetup));
        setSetupChecked(true);
      })
      .catch(() => setSetupChecked(true));
  }, []);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, setupToken }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Initial setup failed");
        return;
      }
      setNeedsSetup(false);
      setNotice("Super Admin account created. Sign in with your new credentials.");
    } catch {
      setError("Network error during initial setup");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          ...(useRecovery ? { recoveryCode } : { mfaCode }),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        if (data?.statusCode === "MFA_REQUIRED") {
          setMfaRequired(true);
        }
        setError(data?.statusMessage || "Admin authentication failed");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D14] flex flex-col justify-between p-6 text-[#EEF0F5]">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-white rounded-lg p-1">
            <Image
              src="/credit-help-center-logo.jpg"
              alt="Credit Help Center logo"
              width={36}
              height={36}
              priority
              className="h-9 w-9 object-contain rounded"
            />
          </div>
          <div className="leading-tight">
            <span className="text-base font-medium text-white block">Credit Help Center</span>
            <span className="text-xs text-[#A3A9B8] block">Internal operations</span>
          </div>
        </div>

        <Link
          href="/"
          className="text-xs font-medium text-[#A3A9B8] hover:text-white transition-colors"
        >
          ← Public site
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-8">
        <div className="bg-white text-[#111827] rounded-2xl overflow-hidden border border-slate-900/[0.08] shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
          <div className="bg-[#11141C] text-[#EEF0F5] px-6 py-5 border-b border-white/[0.08]">
            <p className="text-xs font-mono text-[#A3A9B8] mb-1">
              {needsSetup ? "Initial setup" : "Admin access"}
            </p>
            <h1 className="text-xl font-medium text-white">
              {needsSetup ? "Create Super Admin account" : "Admin operations sign in"}
            </h1>
            <p className="text-xs text-[#A3A9B8] mt-1">
              Authorized staff · Website CMS, services &amp; enquiry operations
            </p>
          </div>

          {!setupChecked ? (
            <div className="p-8 text-center text-xs text-[#525B6C]">Checking configuration...</div>
          ) : needsSetup ? (
            <form onSubmit={handleSetup} className="p-6 space-y-4">
              {error && (
                <div className="px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/25 text-[#DC2626] text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">Full name</label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <User className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Operations Administrator"
                    className="flex-1 text-sm outline-none text-[#111827]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Admin email
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <Mail className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@yourdomain.com"
                    className="flex-1 text-sm outline-none text-[#111827]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Password (min 10 characters)
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <Lock className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="password"
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className="flex-1 text-sm outline-none text-[#111827]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Admin setup token
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <ShieldCheck className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="password"
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value)}
                    placeholder="Server-configured ADMIN_SETUP_TOKEN"
                    className="flex-1 text-sm outline-none text-[#111827]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{loading ? "Configuring..." : "Complete Super Admin setup"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {notice && (
                <div className="px-3 py-2 rounded-lg bg-[#ECFDF5] border border-[#15803D]/25 text-[#15803D] text-xs font-medium">
                  {notice}
                </div>
              )}
              {error && (
                <div className="px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/25 text-[#DC2626] text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Admin email
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5] focus-within:ring-2 focus-within:ring-[#0968D5]/15">
                  <Mail className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter staff email"
                    autoComplete="username"
                    className="flex-1 text-sm outline-none font-normal text-[#111827]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">Password</label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5] focus-within:ring-2 focus-within:ring-[#0968D5]/15">
                  <Lock className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="flex-1 text-sm outline-none font-normal text-[#111827]"
                    required
                  />
                </div>
              </div>

              {mfaRequired && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-[#111827]">
                      {useRecovery ? "One-time recovery code" : "Authenticator 6-digit TOTP"}
                    </label>
                    <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Admin setup token
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <ShieldCheck className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="password"
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value)}
                    placeholder="Server-configured ADMIN_SETUP_TOKEN"
                    className="flex-1 text-sm outline-none text-[#111827]"
                    required
                  />
                </div>
              </div>

              <button
                      type="button"
                      onClick={() => {
                        setUseRecovery(!useRecovery);
                        setMfaCode("");
                        setRecoveryCode("");
                      }}
                      className="text-xs text-[#0968D5] hover:underline cursor-pointer"
                    >
                      {useRecovery ? "Use authenticator code" : "Use recovery code"}
                    </button>
                  </div>
                  <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                    <ShieldCheck
                      className="w-4 h-4 text-[#0968D5] mr-2.5 shrink-0"
                      strokeWidth={1.5}
                    />
                    {useRecovery ? (
                      <input
                        type="text"
                        maxLength={12}
                        value={recoveryCode}
                        onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
                        placeholder="XXXX-XXXX"
                        className="flex-1 text-sm font-mono outline-none text-[#111827]"
                        required
                      />
                    ) : (
                      <input
                        type="text"
                        maxLength={6}
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                        placeholder="6-digit verification code"
                        className="flex-1 text-sm font-mono outline-none text-[#111827]"
                        required
                      />
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Admin setup token
                </label>
                <div className="flex items-center border border-slate-900/[0.15] rounded-lg px-3 py-2 focus-within:border-[#0968D5]">
                  <ShieldCheck className="w-4 h-4 text-[#525B6C] mr-2.5 shrink-0" strokeWidth={1.5} />
                  <input
                    type="password"
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value)}
                    placeholder="Server-configured ADMIN_SETUP_TOKEN"
                    className="flex-1 text-sm outline-none text-[#111827]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-lg bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{loading ? "Signing in..." : "Sign in to admin console"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-[#9CA3AF]">
        Credit Help Center · Internal admin portal
      </footer>
    </div>
  );
}
