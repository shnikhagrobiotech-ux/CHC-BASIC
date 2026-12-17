"use client";

import React, { useEffect, useState } from "react";
import MyAccountShell from "@/components/MyAccountShell";

export default function CustomerPreferencesPage() {
  const [prefs, setPrefs] = useState({
    email: true,
    whatsapp: true,
    sms: false,
    updates: true,
  });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/customer/portal")
      .then((r) => r.json())
      .then((d) => {
        if (d?.response?.preferences) {
          setPrefs(d.response.preferences);
        }
      })
      .catch(() => {});
  }, []);

  const toggle = async (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    await fetch("/api/customer/portal", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prefEmail: next.email,
        prefWhatsapp: next.whatsapp,
        prefSms: next.sms,
        prefUpdates: next.updates,
      }),
    });
    setNotice("Preferences saved.");
  };

  return (
    <MyAccountShell title="Communication Preferences" subtitle="Control how advisors reach you">
      <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6 space-y-3 text-xs">
        {notice && (
          <div className="bg-[#ECFDF5] border border-[#15803D]/25 text-[#15803D] px-3 py-2 rounded-lg font-medium">
            {notice}
          </div>
        )}
        {(
          [
            ["email", "Email notifications"],
            ["whatsapp", "WhatsApp callback updates"],
            ["sms", "SMS reminders"],
            ["updates", "Rate & service updates"],
          ] as const
        ).map(([k, label]) => (
          <label
            key={k}
            className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer"
          >
            <span className="font-medium text-[#111827]">{label}</span>
            <input type="checkbox" checked={prefs[k]} onChange={() => toggle(k)} className="accent-[#0968D5]" />
          </label>
        ))}
      </div>
    </MyAccountShell>
  );
}
