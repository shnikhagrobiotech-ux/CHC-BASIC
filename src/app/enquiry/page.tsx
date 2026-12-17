import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Clock, Mail, PhoneCall, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EnquiryForm from "@/components/EnquiryForm";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";
import { getPublicSitePayload } from "@/lib/public-site";

export const metadata: Metadata = {
  title: "Callback Enquiry | Credit Help Center",
  description:
    "Submit a simple callback enquiry for personal loans, home loans, business loans, credit cards, or credit improvement assistance.",
};

async function DynamicEnquiryContent({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const { services, navigation, settings } = await getPublicSitePayload(false);
  const serviceOptions = services.map((s) => s.name);
  const defaultService = params?.service || serviceOptions[0] || "Personal Loan";

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar navigationProp={navigation} settingsProp={settings} />

      <main className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 py-10 lg:py-14 flex-1">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-[#11141C] border border-white/10 text-[#EEF0F5] rounded-2xl p-6 sm:p-7 space-y-5">
            <span className="text-xs font-mono text-[#A3A9B8]">Callback enquiry · 0 impact</span>
            <h1 className="text-2xl sm:text-3xl font-medium text-white tracking-[-0.02em]">
              Speak with an advisor about your options
            </h1>
            <p className="text-xs sm:text-sm text-[#A3A9B8] leading-relaxed">
              Submit your contact details and preferred financial service. Our team calls back during business hours with clear checklist guidance.
            </p>

            <div className="space-y-3 pt-4 border-t border-white/[0.08] text-xs">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#4CC38A] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>PAN &amp; Aadhaar used strictly for eligibility assistance; no bank statements collected.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <PhoneCall className="w-4 h-4 text-[#A3A9B8] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>Helpline: {settings.contactNumber}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#A3A9B8] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>Email: {settings.supportEmail}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#A3A9B8] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{settings.businessHours}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.08] text-xs text-[#A3A9B8]">
              Looking to estimate installments first?{" "}
              <Link href="/calculators" className="text-white underline font-medium">
                Open EMI &amp; SIP Calculators
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
            <h2 className="text-lg font-medium text-[#111827] mb-1">General enquiry form</h2>
            <p className="text-xs text-[#525B6C] mb-5">
              Fields marked required help our team route your request accurately.
            </p>
            <EnquiryForm
              defaultService={defaultService}
              serviceOptions={serviceOptions}
              source="Dedicated Enquiry Page"
            />
          </div>
        </div>
      </main>

      <Footer navigationProp={navigation} settingsProp={settings} />
      <CustomerSupportWidget />
    </div>
  );
}

export default function EnquiryPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <DynamicEnquiryContent searchParams={searchParams} />
    </Suspense>
  );
}
