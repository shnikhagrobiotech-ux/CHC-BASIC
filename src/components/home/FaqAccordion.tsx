"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { MOTION_DURATION, MOTION_EASE, VIEWPORT_ONCE } from "@/lib/motion";

const DEFAULT_FAQS = [
  {
    q: "Does submitting an enquiry here impact my credit score?",
    a: "No. Submitting a callback enquiry on Credit Help Center does not trigger any credit bureau enquiry.",
  },
  {
    q: "How is monthly EMI calculated in the estimator?",
    a: "The calculator uses the standard reducing-balance EMI formula with monthly payments. Actual lender terms depend on formal verification.",
  },
];

export default function FaqAccordion({
  faqs = DEFAULT_FAQS,
}: {
  faqs?: { q: string; a: string }[];
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const items = faqs.length > 0 ? faqs : DEFAULT_FAQS;

  return (
    <section className="py-16 lg:py-20 bg-white border-t border-slate-900/[0.08]">
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: MOTION_DURATION.reveal, ease: MOTION_EASE.standard }}
          className="mb-8"
        >
          <span className="text-xs font-medium text-[#0968D5]">Clarity &amp; answers</span>
          <h2 className="text-2xl sm:text-3xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
            Frequently asked questions
          </h2>
        </motion.div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={`${idx}-${item.q}`}
                className={`rounded-xl border transition-colors ${
                  isOpen
                    ? "bg-[#F5F7FA] border-[#0968D5]/35"
                    : "bg-white border-slate-900/[0.08] hover:border-slate-900/[0.16]"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0968D5] rounded-xl"
                >
                  <span className="text-sm sm:text-base font-medium text-[#111827]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#4B5565] shrink-0 transition-transform duration-150 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: MOTION_DURATION.dropdown, ease: MOTION_EASE.standard }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-4 text-xs sm:text-sm text-[#4B5565] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
