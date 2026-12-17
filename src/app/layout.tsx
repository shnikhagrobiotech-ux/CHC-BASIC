import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Credit Help Center – Compare Cards, Loans & Check Credit Score Online",
  description:
    "Credit Help Center — Compare credit cards, personal loans, home loans, check free multi-bureau credit score, and manage your MyAccount dashboard.",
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
      </body>
    </html>
  );
}
