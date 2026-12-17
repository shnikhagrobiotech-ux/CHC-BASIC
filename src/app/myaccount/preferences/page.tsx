"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";
import type { CommunicationPreferences } from "@/lib/types";

export default function PreferencesPage() {
  const [prefs, setPrefs] = useState<CommunicationPreferences>({
    whatsapp: true,
    sms: true,
    email: true,
    push: false,
    creditAlerts: true,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/MSP/api/v1/commbox/preference")
      .then((r) => r.json())
      .then((data) => {
        if (data?.status && data.response?.preferences) {
          setPrefs(data.response.preferences);
        }
      })
      .catch(() => {});
  }, []);

  const toggle = async (key: keyof CommunicationPreferences) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setSaved(false);
    const res = await fetch("/api/MSP/api/v1/commbox/preference", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    }).then((r) => r.json());
    if (res?.status) setSaved(true);
  };

  const rows: { key: keyof CommunicationPreferences; title: string; desc: string }[] = [
    {
      key: "creditAlerts",
      title: "Credit Report & Score Alerts",
      desc: "Instant notifications when a new enquiry or score change occurs.",
    },
    {
      key: "whatsapp",
      title: "WhatsApp Updates",
      desc: "Monthly score PDFs and pre-approved offer summaries on WhatsApp.",
    },
    {
      key: "sms",
      title: "SMS Alerts",
      desc: "OTP security notifications and application status SMS.",
    },
    {
      key: "email",
      title: "Email Digest",
      desc: "Monthly credit health insights and customized loan quotes.",
    },
    {
      key: "push",
      title: "App Push Notifications",
      desc: "Bill payment due reminders and cashback alerts.",
    },
  ];

  return (
    <MyAccountShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-medium text-[#111827] tracking-[-0.02em]">
              Communication preferences
            </h1>
            <p className="text-xs text-[#525B6C]">
              Manage how Credit Help Center sends credit alerts and offer updates
            </p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Preferences saved
            </span>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {rows.map((r) => (
            <div key={r.key} className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#052F5F]">{r.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{r.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[r.key]}
                onClick={() => toggle(r.key)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                  prefs[r.key] ? "bg-[#0066FF]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    prefs[r.key] ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </MyAccountShell>
  );
}
