import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileText } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EnquiryForm from "@/components/EnquiryForm";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { services } = await getPublicSitePayload(false);
  const service = services.find((s) => s.slug === slug);
  if (!service) {
    return { title: "Service Not Found | Credit Help Center" };
  }
  return {
    title: service.seo.metaTitle || `${service.name} | Credit Help Center`,
    description: service.seo.metaDescription || service.shortDescription,
    robots: service.seo.noIndex ? { index: false, follow: false } : undefined,
  };
}

async function DynamicServiceContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const { services, products, navigation, settings } = await getPublicSitePayload(false);
  const service = services.find((s) => s.slug === slug);

  if (!service) {
    notFound();
  }

  const relatedProducts = products.filter((p) => {
    if (service.slug.includes("personal")) return p.category === "Personal Loan";
    if (service.slug.includes("business")) return p.category === "Business Loan";
    if (service.slug.includes("home")) return p.category === "Home Loan";
    if (service.slug.includes("card")) return p.category === "Credit Card" || p.category === "Secured Card";
    return false;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar navigationProp={navigation} settingsProp={settings} />

      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10 flex-1 space-y-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B6C] hover:text-[#111827]"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Back to Credit Help Center</span>
        </Link>

        {/* Service Hero */}
        <section className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-mono text-[#0968D5]">{service.category}</span>
            <h1 className="text-3xl sm:text-4xl font-medium text-[#111827] tracking-[-0.02em]">
              {service.name}
            </h1>
            <p className="text-sm sm:text-base text-[#4B5565] leading-relaxed">
              {service.detailedDescription || service.shortDescription}
            </p>

            {service.benefits.length > 0 && (
              <div className="pt-2">
                <h2 className="text-sm font-medium text-[#111827] mb-2.5">Key highlights</h2>
                <ul className="space-y-2 text-xs sm:text-sm text-[#4B5565]">
                  {service.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                        strokeWidth={1.5}
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-900/[0.08]">
              <div className="bg-[#F5F7FA] rounded-xl p-4 border border-slate-900/[0.06]">
                <h3 className="text-xs font-medium text-[#111827] mb-1">
                  General eligibility info
                </h3>
                <p className="text-xs text-[#4B5565] leading-relaxed">{service.eligibilityInfo}</p>
              </div>
              <div className="bg-[#F5F7FA] rounded-xl p-4 border border-slate-900/[0.06]">
                <h3 className="text-xs font-medium text-[#111827] mb-1 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#525B6C]" strokeWidth={1.5} />
                  <span>Typical document checklist</span>
                </h3>
                <ul className="space-y-1 text-xs text-[#4B5565]">
                  {service.requiredDocuments.map((d) => (
                    <li key={d}>• {d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Embedded Callback Form */}
          <div className="lg:col-span-5 bg-[#F5F7FA] rounded-xl border border-slate-900/[0.08] p-5 sm:p-6">
            <h2 className="text-base font-medium text-[#111827] mb-1">{service.ctaLabel}</h2>
            <p className="text-xs text-[#525B6C] mb-4">
              Request a callback without uploading sensitive KYC or bank documents.
            </p>
            <EnquiryForm
              defaultService={service.name}
              serviceOptions={services.map((s) => s.name)}
              source={`${service.name} Service Page`}
              compact
            />
          </div>
        </section>

        {/* Related Informational Product Listings */}
        {relatedProducts.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-medium text-[#111827]">
              Informational listings in {service.category}
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-xl border border-slate-900/[0.08] p-5 space-y-2.5"
                >
                  <p className="text-xs font-mono text-[#525B6C]">{p.lenderName}</p>
                  <h3 className="text-base font-medium text-[#111827]">{p.name}</h3>
                  <p className="text-xs text-[#4B5565]">{p.description}</p>
                  <div className="text-xs pt-2 border-t border-slate-900/[0.06] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#525B6C]">Published Rate / APR</span>
                      <span className="font-medium text-[#111827]">{p.interestRateOrApr}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#525B6C]">Fees</span>
                      <span className="font-medium text-[#111827]">{p.fees}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Service FAQs */}
        {service.faqs.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-medium text-[#111827]">
              Frequently asked questions — {service.name}
            </h2>
            <div className="divide-y divide-slate-900/[0.08]">
              {service.faqs.map((faq) => (
                <div key={faq.q} className="py-3.5">
                  <p className="text-sm font-medium text-[#111827]">{faq.q}</p>
                  <p className="text-xs sm:text-sm text-[#4B5565] mt-1">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer navigationProp={navigation} settingsProp={settings} />
      <CustomerSupportWidget />
    </div>
  );
}

export default function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <DynamicServiceContent params={params} />
    </Suspense>
  );
}
