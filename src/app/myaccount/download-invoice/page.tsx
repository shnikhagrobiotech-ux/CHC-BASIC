"use client";

import React, { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";
import type { InvoiceRecord } from "@/lib/types";

export default function DownloadInvoicePage() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);

  useEffect(() => {
    fetch("/api/MSP/api/v1/myAccount/transactions")
      .then((r) => r.json())
      .then((data) => {
        if (data?.status) setInvoices(data.response?.invoices ?? []);
      })
      .catch(() => {});
  }, []);

  const downloadReceiptText = (inv: InvoiceRecord) => {
    const content = [
      "CREDIT HELP CENTER FINANCIAL SERVICES PVT. LTD.",
      "--------------------------------------------------",
      `Receipt ID:      ${inv.receiptId}`,
      `Order ID:        ${inv.orderId}`,
      `Product:         ${inv.productName} (${inv.productCode})`,
      `Date:            ${inv.receiptDate}`,
      `Payment Mode:    ${inv.paymentMode}`,
      `Amount Paid:     INR ${inv.transactionAmount}.00`,
      `Status:          ${inv.status}`,
      "--------------------------------------------------",
      "Thank you for using Credit Help Center MyAccount.",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${inv.receiptId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MyAccountShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-[#052F5F]">My Invoices &amp; Receipts</h1>
          <p className="text-xs text-slate-500">
            Download receipts for Credit Health Report and Credit Advisory subscriptions.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
          {invoices.map((inv) => (
            <div
              key={inv.receiptId}
              className="p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.08] text-[#4B5565] flex items-center justify-center">
                  <FileText className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#111827]">{inv.productName}</p>
                  <p className="text-xs text-[#525B6C]">
                    Receipt <span className="font-mono">{inv.receiptId}</span> · {inv.receiptDate} ·{" "}
                    {inv.paymentMode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-[#111827] tabular-nums">₹{inv.transactionAmount}</span>
                <button
                  onClick={() => downloadReceiptText(inv)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Download</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </MyAccountShell>
  );
}
