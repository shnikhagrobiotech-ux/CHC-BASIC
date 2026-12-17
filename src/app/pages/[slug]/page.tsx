import React, { Suspense } from "react";
import type { Metadata } from "next";
import CmsPublicPageView from "@/components/CmsPublicPageView";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { pages } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === slug);
  return {
    title: page?.seo.metaTitle || `${page?.title ?? "Information"} | Credit Help Center`,
    description: page?.seo.metaDescription || page?.summary,
  };
}

async function CustomCmsPageLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CmsPublicPageView slug={slug} />;
}

export default function CustomCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <CustomCmsPageLoader params={params} />
    </Suspense>
  );
}
