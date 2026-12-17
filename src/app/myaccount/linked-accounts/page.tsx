"use client";

import React, { useEffect, useState } from "react";
import { Building2, RefreshCw, ShieldCheck } from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";
import type { FinvuAccount } from "@/lib/types";

export default function LinkedAccountsPage() {
  const [accounts, setAccounts] = useState<FinvuAccount[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [consentId, setConsentId] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/OVI/api/v1/FI/getAccountsDetail")
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        if (res?.status && res.response) {
          setAccounts(res.response.accounts ?? []);
          setTotalBalance(res.response.totalBalance ?? 0);
          setConsentId(res.response.consentId ?? "");
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/OVI/api/v1/FI/refreshData", { method: "POST" }).then((r) =>
        r.json()
      );
      if (res?.status && res.response) {
        setAccounts(res.response.accounts ?? []);
        setTotalBalance(res.response.totalBalance ?? 0);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const toggleConsent = async (accountId: string, nextVal: boolean) => {
    const res = await fetch("/api/OVI/api/v2/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, consentActive: nextVal }),
    }).then((r) => r.json());
    if (res?.status && res.response?.accounts) {
      const nextAccounts: FinvuAccount[] = res.response.accounts;
      setAccounts(nextAccounts);
      setTotalBalance(
        nextAccounts.filter((a) => a.consentActive).reduce((s, a) => s + a.balance, 0)
      );
    }
  };

  return (
    <MyAccountShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Finvu Account Aggregator (OVI)</span>
            </div>
            <h1 className="text-xl font-bold text-[#052F5F]">Linked Bank Accounts</h1>
            <p className="text-xs text-slate-500">
              Consent ID: <span className="font-mono">{consentId}</span>
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "pb-spin" : ""}`} />
            <span>{refreshing ? "Syncing Balances..." : "Refresh Balances"}</span>
          </button>
        </div>

        {/* Total Balance Banner */}
        <div className="rounded-xl bg-[#11141C] border border-white/10 text-[#EEF0F5] p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#A3A9B8]">Total consented balance</p>
            <p className="text-3xl font-medium text-white tabular-nums mt-1">
              ₹{totalBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="text-xs font-mono text-[#A3A9B8]">
            {accounts.filter((a) => a.consentActive).length} of {accounts.length} accounts active
          </div>
        </div>

        {/* Account Cards */}
        <div className="space-y-4">
          {accounts.map((acc) => (
            <div
              key={acc.accountId}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F2F7FF] text-[#0066FF] flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#052F5F]">
                      {acc.bankName} • {acc.accountType}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">{acc.maskedAccountNumber}</p>
                  </div>
                </div>

                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <p className="text-base font-bold text-[#052F5F]">
                      {acc.consentActive
                        ? `₹${acc.balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                        : "Paused"}
                    </p>
                    <p className="text-[11px] text-slate-400">Synced: {acc.lastSyncedAt}</p>
                  </div>

                  <button
                    onClick={() => toggleConsent(acc.accountId, !acc.consentActive)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      acc.consentActive
                        ? "border-rose-200 text-rose-600 hover:bg-rose-50"
                        : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    {acc.consentActive ? "Revoke Consent" : "Enable Consent"}
                  </button>
                </div>
              </div>

              {acc.consentActive && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase mb-2">
                    Recent Transactions
                  </p>
                  <div className="divide-y divide-slate-100 text-xs">
                    {acc.transactions.map((tx) => (
                      <div key={tx.id} className="py-2 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-[#1C1D1F]">{tx.narration}</p>
                          <p className="text-[11px] text-slate-400">{tx.date}</p>
                        </div>
                        <span
                          className={`font-bold ${
                            tx.type === "CREDIT" ? "text-emerald-600" : "text-slate-700"
                          }`}
                        >
                          {tx.type === "CREDIT" ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </MyAccountShell>
  );
}
