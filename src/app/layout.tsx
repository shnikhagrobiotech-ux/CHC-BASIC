import type { Metadata } from "next";
import AnalyticsScripts from "@/components/AnalyticsScripts";
import { getSiteUrl, isStagingMode } from "@/lib/env";
import "./globals.css";

const gscToken = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();
const staging = isStagingMode();

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Credit Help Center – Make Informed Financial Decisions",
  description:
    "Explore loan options, understand your credit profile, calculate EMIs and connect with Credit Help Center for personalized financial assistance.",
  ...(staging ? { robots: { index: false, follow: false } } : {}),
  ...(gscToken && !staging ? { verification: { google: gscToken } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F5F7FA] text-[#111827] font-sans">
        {staging && (
          <div className="bg-[#11141C] text-[#EEF0F5] text-xs py-1.5 px-4 text-center border-b border-white/[0.08]">
            Testing environment — Synthetic staging data only · Search indexing disabled
          </div>
        )}
        {children}
        {!staging && <AnalyticsScripts />}
      </body>
    </html>
  );
}
