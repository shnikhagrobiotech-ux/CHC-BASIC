import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import HomeClient from "@/components/home/HomeClient";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { getPublicSitePayload, getStaticFallbackPublicPayload } from "@/lib/public-site";

export async function generateMetadata(): Promise<Metadata> {
  const { homepage } = await getPublicSitePayload(false);
  return {
    title: homepage.seo.metaTitle,
    description: homepage.seo.metaDescription,
    robots: homepage.seo.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: homepage.seo.metaTitle,
      description: homepage.seo.metaDescription,
      images: homepage.seo.ogImage ? [homepage.seo.ogImage] : undefined,
    },
  };
}

async function DynamicHomeLoader({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const wantsPreview = params?.preview === "1";
  const adminSession = wantsPreview ? await getAdminSessionFromCookies() : null;
  const payload = await getPublicSitePayload(Boolean(adminSession));

  return (
    <HomeClient
      isPreview={payload.isPreview}
      homepage={payload.homepage}
      services={payload.services}
      products={payload.products}
      banners={payload.banners}
      navigation={payload.navigation}
      settings={payload.settings}
    />
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const fallbackPayload = getStaticFallbackPublicPayload();

  return (
    <Suspense
      fallback={
        <HomeClient
          isPreview={false}
          homepage={fallbackPayload.homepage}
          services={fallbackPayload.services}
          products={fallbackPayload.products}
          banners={fallbackPayload.banners}
          navigation={fallbackPayload.navigation}
          settings={fallbackPayload.settings}
        />
      }
    >
      <DynamicHomeLoader searchParams={searchParams} />
    </Suspense>
  );
}
