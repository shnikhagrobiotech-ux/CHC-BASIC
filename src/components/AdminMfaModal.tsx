"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, X } from "lucide-react";

export default function AdminMfaModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [remainingCodes, setRemainingCodes] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualSecret, setManualSecret] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch("/api/admin/auth/mfa/status")
      .then((r) => r.json())
      .then((d) => {
        setError("");
        setRecoveryCodes([]);
        setQrDataUrl("");
        setManualSecret("");
        if (d?.status && d.response) {
          setMfaEnabled(Boolean(d.response.mfaEnabled));
          setRemainingCodes(Number(d.response.remainingRecoveryCodes ?? 0));
        }
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const startEnroll = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/mfa/enroll", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Failed to start MFA enrollment.");
        return;
      }
      setQrDataUrl(data.response.qrDataUrl);
      setManualSecret(data.response.manualSecret);
    } catch {
      setError("Network error while starting MFA enrollment.");
    } finally {
      setLoading(false);
    }
  };

  const confirmEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Invalid verification code.");
        return;
      }
      setMfaEnabled(true);
      setRecoveryCodes(data.response.recoveryCodes ?? []);
      setRemainingCodes((data.response.recoveryCodes ?? []).length);
      setQrDataUrl("");
      setManualSecret("");
      setTotpCode("");
    } catch {
      setError("Network error while verifying TOTP code.");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/mfa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: disablePassword, code: disableCode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        setError(data?.statusMessage || "Unable to disable MFA.");
        return;
      }
      setMfaEnabled(false);
      setRemainingCodes(0);
      setDisablePassword("");
      setDisableCode("");
    } catch {
      setError("Network error while disabling MFA.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl border border-slate-900/[0.08] text-[#111827]">
        <button
          onClick={onClose}
          aria-label="Close MFA modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="w-5 h-5 text-[#0968D5]" />
          <h3 className="text-lg font-medium text-[#111827]">Administrator MFA (TOTP)</h3>
        </div>

        <p className="text-xs text-[#4B5565] mb-4">
          Status:{" "}
          <strong className={mfaEnabled ? "text-[#15803D]" : "text-[#B45309]"}>
            {mfaEnabled ? `Enabled (${remainingCodes} recovery codes remaining)` : "Not enabled"}
          </strong>
        </p>

        {error && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/25 text-[#DC2626] text-xs font-medium">
            {error}
          </div>
        )}

        {recoveryCodes.length > 0 && (
          <div className="mb-4 p-4 rounded-xl bg-[#ECFDF5] border border-[#15803D]/25 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              <span>MFA enabled! Save these one-time recovery codes securely:</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs bg-white p-2.5 rounded-lg border border-slate-200">
              {recoveryCodes.map((c) => (
                <div key={c} className="text-[#111827]">
                  {c}
                </div>
              ))}
            </div>
          </div>
        )}

        {!mfaEnabled && !qrDataUrl && (
          <button
            type="button"
            disabled={loading}
            onClick={startEnroll}
            className="w-full h-10 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium cursor-pointer"
          >
            {loading ? "Generating secret..." : "Set up Authenticator App (QR Code)"}
          </button>
        )}

        {qrDataUrl && (
          <form onSubmit={confirmEnroll} className="space-y-3 text-xs">
            <div className="flex flex-col items-center bg-[#F5F7FA] p-4 rounded-xl border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="TOTP MFA QR Code" className="w-44 h-44 rounded" />
              <p className="mt-2 text-[11px] text-[#525B6C] text-center">
                Manual key: <code className="font-mono text-[#111827]">{manualSecret}</code>
              </p>
            </div>
            <div>
              <label className="block font-medium mb-1">Enter 6-digit code from app</label>
              <input
                type="text"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm outline-none focus:border-[#0968D5]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white font-medium cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify & Enable MFA"}
            </button>
          </form>
        )}

        {mfaEnabled && recoveryCodes.length === 0 && (
          <form onSubmit={handleDisable} className="space-y-3 text-xs border-t border-slate-200 pt-4">
            <p className="font-medium text-[#111827] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#525B6C]" />
              <span>Disable MFA</span>
            </p>
            <input
              type="password"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder="Current admin password"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#0968D5]"
              required
            />
            <input
              type="text"
              maxLength={6}
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))}
              placeholder="Current 6-digit TOTP code"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono outline-none focus:border-[#0968D5]"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 rounded-lg border border-[#DC2626]/30 text-[#DC2626] hover:bg-[#FEF2F2] font-medium cursor-pointer"
            >
              Disable MFA
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
