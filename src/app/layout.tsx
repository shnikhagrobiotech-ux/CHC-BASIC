import type { Metadata } from "next";
import AnalyticsScripts from "@/components/AnalyticsScripts";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const gscToken = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Credit Help Center – Make Informed Financial Decisions",
  description:
    "Explore loan options, understand your credit profile, calculate EMIs and connect with Credit Help Center for personalized financial assistance.",
  ...(gscToken ? { verification: { google: gscToken } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F5F7FA] text-[#111827] font-sans">
        {children}
        <AnalyticsScripts />
      </body>
    </html>
  );
}
