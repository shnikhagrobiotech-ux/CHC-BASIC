import React, { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ArrowLeft, Mail, MapPin, PhoneCall } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import EnquiryForm from "@/components/EnquiryForm";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";
import { getPublicSitePayload } from "@/lib/public-site";
import { sanitizeRichHtml } from "@/lib/sanitize";

async function DynamicCmsPageInner({ slug }: { slug: string }) {
  await connection();
  const { pages, services, navigation, settings } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === slug);
  if (!page) {
    const allPublished = await prisma.page.findMany({
      where: { status: "published" },
      select: { slug: true, previousSlugsJson: true },
    });
    const redirected = allPublished.find((row) => {
      try {
        const prev = JSON.parse(row.previousSlugsJson || "[]") as string[];
        return prev.includes(slug);
      } catch {
        return false;
      }
    });
    if (redirected) {
      redirect(`/pages/${redirected.slug}`);
    }
    notFound();
  }

  const isContact = page.pageType === "contact" || page.slug === "contact";

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar navigationProp={navigation} settingsProp={settings} />

      <main className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 py-10 flex-1 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B6C] hover:text-[#111827]"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Back to homepage</span>
        </Link>

        <article className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-10 space-y-4">
          <div className="border-b border-slate-900/[0.08] pb-4">
            <span className="text-xs font-mono text-[#0968D5]">{page.pageType}</span>
            <h1 className="text-3xl font-medium text-[#111827] tracking-[-0.02em] mt-1">
              {page.title}
            </h1>
            {page.summary && <p className="text-sm text-[#4B5565] mt-2">{page.summary}</p>}
          </div>

          <div
            className="prose prose-sm max-w-none text-[#4B5565] space-y-3 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-[#111827] [&_h2]:pt-2 [&_h3]:text-base [&_h3]:font-medium [&_h3]:text-[#111827] [&_ul]:list-disc [&_ul]:pl-5 [&_li]:py-0.5 [&_strong]:text-[#111827]"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(page.contentHtml) }}
          />
        </article>

        {isContact && (
          <div className="grid md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 bg-white rounded-xl border border-slate-900/[0.08] p-6 space-y-4 text-xs text-[#4B5565]">
              <h2 className="text-base font-medium text-[#111827]">Contact details</h2>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#0968D5] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{settings.businessAddress}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <PhoneCall className="w-4 h-4 text-[#0968D5] shrink-0" strokeWidth={1.5} />
                <span>{settings.contactNumber}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0968D5] shrink-0" strokeWidth={1.5} />
                <span>{settings.supportEmail}</span>
              </div>
              <p className="text-[#525B6C] pt-2 border-t border-slate-900/[0.08]">
                {settings.businessHours}
              </p>
            </div>

            <div className="md:col-span-7 bg-white rounded-xl border border-slate-900/[0.08] p-6">
              <h2 className="text-base font-medium text-[#111827] mb-3">Send a callback enquiry</h2>
              <EnquiryForm
                serviceOptions={services.map((s) => s.name)}
                source="Contact Us Page"
              />
            </div>
          </div>
        )}
      </main>

      <Footer navigationProp={navigation} settingsProp={settings} />
      <CustomerSupportWidget />
    </div>
  );
}

export default function CmsPublicPageView({ slug }: { slug: string }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <DynamicCmsPageInner slug={slug} />
    </Suspense>
  );
}
