"use client";

import React, { useEffect, useState } from "react";
import MyAccountShell from "@/components/MyAccountShell";

interface TicketItem {
  ticketId: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  adminReply: string;
  createdAt: string;
}

export default function CustomerSupportPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/customer/portal")
      .then((r) => r.json())
      .then((d) => {
        if (d?.response?.supportRequests) {
          setTickets(d.response.supportRequests);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/customer/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: "General Support", subject, message }),
      });
      if (res.ok) {
        setSubject("");
        setMessage("");
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <MyAccountShell title="Support Requests" subtitle="Raise a ticket or track advisor replies">
      <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6 space-y-4 text-xs">
        <form onSubmit={submit} className="space-y-3">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#0968D5]"
            required
          />
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 outline-none focus:border-[#0968D5]"
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#111827] text-white font-medium cursor-pointer"
          >
            {saving ? "Submitting..." : "Create Support Ticket"}
          </button>
        </form>

        <div className="divide-y divide-slate-100 pt-2">
          {tickets.map((t) => (
            <div key={t.ticketId} className="py-3 space-y-1">
              <div className="flex justify-between">
                <span className="font-mono text-[#525B6C]">{t.ticketId}</span>
                <span className="font-medium text-[#0968D5]">{t.status}</span>
              </div>
              <p className="font-medium text-[#111827]">{t.subject}</p>
              <p className="text-[#4B5565]">{t.message}</p>
              {t.adminReply && <p className="text-[#15803D]">Reply: {t.adminReply}</p>}
            </div>
          ))}
        </div>
      </div>
    </MyAccountShell>
  );
}
