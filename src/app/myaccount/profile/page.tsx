"use client";

import React, { useEffect, useState } from "react";
import MyAccountShell from "@/components/MyAccountShell";

export default function CustomerProfilePage() {
  const [fullName, setFullName] = useState("");
  const [emailId, setEmailId] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [mobileNo, setMobileNo] = useState("");
  const [city, setCity] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/customer/portal")
      .then((r) => r.json())
      .then((d) => {
        const p = d?.response?.profile;
        if (p) {
          setFullName(p.fullName ?? "");
          setEmailId(p.emailId ?? "");
          setEmailVerified(Boolean(p.emailVerified));
          setMobileNo(p.mobileNo ?? "");
          setCity(p.city ?? "");
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/customer/portal", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, mobileNo, city }),
      });
      if (res.ok) {
        setNotice("Profile updated.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <MyAccountShell title="My Profile" subtitle="Manage your contact details">
      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-900/[0.08] p-6 space-y-4 text-xs">
        {notice && (
          <div className="bg-[#ECFDF5] border border-[#15803D]/25 text-[#15803D] px-3 py-2 rounded-lg font-medium">
            {notice}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-[#111827] mb-1">Full name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#0968D5]"
              required
            />
          </div>
          <div>
            <label className="block font-medium text-[#111827] mb-1">
              Email {emailVerified ? "(Verified)" : ""}
            </label>
            <input
              value={emailId}
              disabled
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-500"
            />
          </div>
          <div>
            <label className="block font-medium text-[#111827] mb-1">Mobile number (optional)</label>
            <input
              value={mobileNo}
              maxLength={10}
              onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, ""))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#0968D5]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#111827] mb-1">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#0968D5]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </MyAccountShell>
  );
}
