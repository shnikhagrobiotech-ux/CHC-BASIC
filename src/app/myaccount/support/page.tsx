"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Mail, PhoneCall, Send } from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";
import type { SupportTicket } from "@/lib/types";

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export default function SupportPage() {
  const [tab, setTab] = useState<"faqs" | "query" | "contact">("faqs");
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>("faq_1");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [category, setCategory] = useState("Credit Report");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState("");

  useEffect(() => {
    fetch("/api/MSP/api/v1/myAccount/getSupport")
      .then((r) => r.json())
      .then((data) => {
        if (data?.status && data.response) {
          setFaqs(data.response.faqs ?? []);
          setTickets(data.response.tickets ?? []);
        }
      })
      .catch(() => {});
  }, []);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setTicketSuccess("");
    try {
      const res = await fetch("/api/BSP/api/v1/myAccount/supportMail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, subject, message }),
      });
      const data = await res.json();
      if (data?.status && data.response?.ticket) {
        setTickets((prev) => [data.response.ticket, ...prev]);
        setTicketSuccess(`Ticket ${data.response.ticket.ticketId} submitted.`);
        setSubject("");
        setMessage("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MyAccountShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-medium text-[#111827] tracking-[-0.02em]">Help &amp; support</h1>
          <p className="text-xs text-[#525B6C]">
            Browse FAQs, raise a credit report query, or reach Credit Help Center support
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-900/[0.08]">
          {[
            { id: "faqs" as const, label: "FAQs" },
            { id: "query" as const, label: "Submit a query" },
            { id: "contact" as const, label: "Contact us" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                tab === t.id ? "bg-[#111827] text-white" : "text-[#4B5565] hover:text-[#111827]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "faqs" && (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {faqs.map((f) => {
              const isOpen = openFaq === f.id;
              return (
                <div key={f.id} className="p-4">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : f.id)}
                    className="w-full flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-xs text-[#525B6C]">
                        {f.category}
                      </span>
                      <p className="text-sm font-medium text-[#111827]">{f.question}</p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === "query" && (
          <div className="space-y-6">
            <form
              onSubmit={submitTicket}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4"
            >
              {ticketSuccess && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{ticketSuccess}</span>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white outline-none"
                  >
                    <option>Credit Report</option>
                    <option>Credit Card Offer</option>
                    <option>Personal Loan</option>
                    <option>Finvu Account Aggregator</option>
                    <option>Invoices &amp; Payments</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#052F5F] mb-1">Subject</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your issue"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
                    required
                  />
                </div>
              </div>
              <div className="text-xs">
                <label className="block font-semibold text-[#052F5F] mb-1">Description</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your query or dispute details..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "Submitting..." : "Submit Query"}</span>
              </button>
            </form>

            {tickets.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                <h2 className="text-sm font-bold text-[#052F5F] mb-3">Your Support Tickets</h2>
                <div className="space-y-2.5">
                  {tickets.map((t) => (
                    <div
                      key={t.ticketId}
                      className="p-3.5 rounded-xl bg-[#F7F9FC] border border-slate-100 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#052F5F]">
                          {t.ticketId} — {t.subject}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {t.category} • {t.createdAt}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0066FF]">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "contact" && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
              <PhoneCall className="w-6 h-6 text-[#0066FF] mb-3" />
              <h3 className="text-sm font-bold text-[#052F5F]">Toll-Free Customer Care</h3>
              <p className="text-base font-bold text-[#1C1D1F] mt-1">1800-208-8877</p>
              <p className="text-xs text-slate-500 mt-1">Mon – Sat, 9:30 AM to 6:30 PM IST</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
              <Mail className="w-6 h-6 text-[#D90368] mb-3" />
              <h3 className="text-sm font-bold text-[#052F5F]">Email Support</h3>
              <p className="text-base font-bold text-[#1C1D1F] mt-1">care@credithelpcenter.in</p>
              <p className="text-xs text-slate-500 mt-1">Typical response within 24 business hours</p>
            </div>
          </div>
        )}
      </div>
    </MyAccountShell>
  );
}
