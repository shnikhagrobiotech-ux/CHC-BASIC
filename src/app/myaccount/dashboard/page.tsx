"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Mail, MessageSquare, Phone, PlusCircle } from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";

interface PortalData {
  profile: {
    id: string;
    fullName: string;
    emailId: string;
    emailVerified: boolean;
    mobileNo: string;
    mobileVerified: boolean;
    city: string;
    authProvider: string;
    registeredAt: string;
  };
  preferences: {
    email: boolean;
    whatsapp: boolean;
    sms: boolean;
    updates: boolean;
  };
  enquiries: {
    id: string;
    referenceNo: string;
    interestedService: string;
    city: string;
    status: string;
    followUpDate: string;
    createdAt: string;
  }[];
  supportRequests: {
    ticketId: string;
    category: string;
    subject: string;
    message: string;
    status: string;
    adminReply: string;
    createdAt: string;
  }[];
}

export default function CustomerDashboardPage() {
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadPortal = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/customer/portal");
      const json = await res.json();
      if (res.ok && json?.status) {
        setData(json.response);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/customer/portal")
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.status) {
          setData(json.response);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const togglePref = async (key: "email" | "whatsapp" | "sms" | "updates") => {
    if (!data) return;
    const next = { ...data.preferences, [key]: !data.preferences[key] };
    setData({ ...data, preferences: next });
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
    setNotice("Communication preferences updated.");
  };

  const submitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/customer/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "General Enquiry", subject, message }),
      });
      if (res.ok) {
        setSubject("");
        setMessage("");
        setNotice("Support request submitted.");
        await loadPortal();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <MyAccountShell
      title="Customer Overview"
      subtitle="Track your submitted enquiries, support requests, and communication preferences"
    >
      {loading || !data ? (
        <div className="bg-white rounded-xl border border-slate-900/[0.08] p-8 text-center text-xs text-[#525B6C]">
          Loading your portal records...
        </div>
      ) : (
        <div className="space-y-5">
          {notice && (
            <div className="bg-[#ECFDF5] border border-[#15803D]/25 text-[#15803D] text-xs px-4 py-2.5 rounded-xl font-medium">
              {notice}
            </div>
          )}

          {/* Profile Summary */}
          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6 grid sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-[#525B6C] block">Account Holder</span>
              <strong className="text-sm font-medium text-[#111827] mt-0.5 block">
                {data.profile.fullName}
              </strong>
              <span className="text-[11px] text-[#525B6C]">{data.profile.city}</span>
            </div>
            <div>
              <span className="text-[#525B6C] flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> Email
              </span>
              <strong className="text-sm font-medium text-[#111827] mt-0.5 block break-all">
                {data.profile.emailId || "Not set"}
              </strong>
              {data.profile.emailVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#15803D] mt-0.5">
                  <CheckCircle2 className="w-3 h-3" /> Verified email
                </span>
              )}
            </div>
            <div>
              <span className="text-[#525B6C] flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" /> Mobile
              </span>
              <strong className="text-sm font-medium text-[#111827] mt-0.5 block">
                {data.profile.mobileNo || "Not provided"}
              </strong>
              {data.profile.mobileNo && (
                <span className="text-[11px] text-[#525B6C]">
                  {data.profile.mobileVerified ? "Verified" : "Unverified contact"}
                </span>
              )}
            </div>
          </div>

          {/* My Enquiries */}
          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-medium text-[#111827]">
                My Enquiries ({data.enquiries.length})
              </h2>
              <Link
                href="/enquiry"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0968D5] hover:underline"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>New enquiry</span>
              </Link>
            </div>
            {data.enquiries.length === 0 ? (
              <p className="text-xs text-[#525B6C] py-4">
                No enquiries submitted yet. Submit an enquiry anytime without logging in.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {data.enquiries.map((e) => (
                  <div key={e.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[#0968D5] font-medium">{e.referenceNo}</span>
                      <p className="font-medium text-[#111827] mt-0.5">{e.interestedService}</p>
                      <p className="text-[#525B6C]">{e.city} · Submitted {e.createdAt}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#0968D5] font-medium">
                      {e.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Support Requests */}
          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6 space-y-4">
            <h2 className="text-base font-medium text-[#111827] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#0968D5]" />
              <span>Support Requests ({data.supportRequests.length})</span>
            </h2>

            {data.supportRequests.map((t) => (
              <div key={t.ticketId} className="p-3.5 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.06] text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[#525B6C]">{t.ticketId}</span>
                  <span className="font-medium text-[#0968D5]">{t.status}</span>
                </div>
                <p className="font-medium text-[#111827] mt-1">{t.subject}</p>
                <p className="text-[#4B5565] mt-1">{t.message}</p>
                {t.adminReply && (
                  <p className="mt-2 pt-2 border-t border-slate-200 text-[#15803D]">
                    Advisor reply: {t.adminReply}
                  </p>
                )}
              </div>
            ))}

            <form onSubmit={submitSupport} className="space-y-3 pt-2 border-t border-slate-100 text-xs">
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Support subject"
                className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] outline-none focus:border-[#0968D5]"
                required
              />
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe how our team can help you"
                className="w-full px-3 py-2 rounded-lg border border-slate-900/[0.14] outline-none focus:border-[#0968D5]"
                required
              />
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#111827] text-white font-medium cursor-pointer"
              >
                {saving ? "Sending..." : "Submit Support Request"}
              </button>
            </form>
          </div>

          {/* Communication Preferences */}
          <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6">
            <h2 className="text-base font-medium text-[#111827] mb-3">Communication Preferences</h2>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ["email", "Email updates"],
                  ["whatsapp", "WhatsApp advisor callbacks"],
                  ["sms", "SMS reminders"],
                  ["updates", "Service & rate alerts"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 cursor-pointer"
                >
                  <span className="font-medium text-[#111827]">{label}</span>
                  <input
                    type="checkbox"
                    checked={data.preferences[key]}
                    onChange={() => togglePref(key)}
                    className="accent-[#0968D5]"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </MyAccountShell>
  );
}
