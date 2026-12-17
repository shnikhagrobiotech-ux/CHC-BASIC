"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle, Send, X } from "lucide-react";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

interface SupportMessage {
  sender: "support" | "user";
  text: string;
  link?: { label: string; href: string };
}

const QUICK_TOPICS = [
  "How do I check my credit report?",
  "Compare loans and cards",
  "Calculate Personal Loan EMI",
  "What is Finvu Account Aggregator?",
];

function getSupportReply(query: string): SupportMessage {
  const q = query.toLowerCase();
  if (q.includes("cibil") || q.includes("score") || q.includes("report") || q.includes("dispute")) {
    return {
      sender: "support",
      text: "You can inspect your credit score factors, 6-month trend, and open discrepancy tickets inside your MyAccount dashboard.",
      link: { label: "Open Credit Health Dashboard →", href: "/myaccount/dashboard" },
    };
  }
  if (q.includes("card") || q.includes("offer") || q.includes("loan")) {
    return {
      sender: "support",
      text: "Explore seeded card and loan comparison options matched to your demo profile inside MyAccount.",
      link: { label: "Explore Dashboard Offers →", href: "/myaccount/dashboard" },
    };
  }
  if (q.includes("emi") || q.includes("sip") || q.includes("calc")) {
    return {
      sender: "support",
      text: "Use our interactive Loan EMI, Mutual Fund SIP, and Fixed Deposit calculators to estimate monthly repayments and totals.",
      link: { label: "Open Calculators →", href: "/calculators" },
    };
  }
  if (q.includes("finvu") || q.includes("aa") || q.includes("bank")) {
    return {
      sender: "support",
      text: "Manage demo Account Aggregator bank consents and review account statements inside Linked Accounts.",
      link: { label: "Manage Linked Accounts →", href: "/myaccount/linked-accounts" },
    };
  }
  return {
    sender: "support",
    text: "Choose a quick topic below or open the Help & Support Center to raise a ticket.",
    link: { label: "Open Help & Support Center →", href: "/myaccount/support" },
  };
}

export default function CustomerSupportWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<SupportMessage[]>([
    {
      sender: "support",
      text: "How can we help you navigate Credit Help Center?",
    },
  ]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = getSupportReply(trimmed);
    setMessages((prev) => [...prev, { sender: "user", text: trimmed }, reply]);
    setInput("");
  };

  return (
    <>
      <button
        id="chcSupportFab"
        aria-label="Help — Open customer support guide"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 h-10 px-3.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white border border-white/10 shadow-[0_4px_14px_rgba(17,24,39,0.18)] flex items-center gap-2 text-xs font-medium transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0968D5] cursor-pointer"
      >
        {open ? (
          <X className="w-4 h-4" strokeWidth={1.5} />
        ) : (
          <HelpCircle className="w-4 h-4" strokeWidth={1.5} />
        )}
        <span>{open ? "Close" : "Help"}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: MOTION_DURATION.dropdown, ease: MOTION_EASE.standard }}
            className="fixed bottom-18 right-5 z-40 w-[340px] sm:w-[368px] bg-white rounded-xl shadow-[0_8px_24px_rgba(17,24,39,0.12)] border border-slate-900/[0.08] overflow-hidden flex flex-col max-h-[500px]"
          >
            <div className="bg-[#111827] text-white px-4 py-3.5 flex items-center justify-between border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-sm font-medium leading-tight">Customer support</p>
                  <p className="text-xs text-[#A3A9B8]">Help &amp; navigation guide</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close support panel"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-3.5 space-y-3 overflow-y-auto flex-1 bg-[#F5F7FA]">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.sender === "user"
                        ? "bg-[#0968D5] text-white"
                        : "bg-white text-[#111827] border border-slate-900/[0.08]"
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.link && (
                      <Link
                        href={m.link.href}
                        onClick={() => setOpen(false)}
                        className="inline-block mt-2 text-[#0968D5] font-semibold hover:underline"
                      >
                        {m.link.label}
                      </Link>
                    )}
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    onClick={() => sendMessage(topic)}
                    className="text-[11px] bg-white border border-blue-200 text-[#052F5F] hover:bg-[#F2F7FF] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search help topics (credit, EMI, support)..."
                className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-100 outline-none focus:ring-2 focus:ring-[#0066FF]/20"
              />
              <button
                type="submit"
                aria-label="Send support question"
                className="w-8 h-8 rounded-xl bg-[#0968D5] hover:bg-[#054FA8] text-white flex items-center justify-center cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
