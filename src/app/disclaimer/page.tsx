import type { Metadata } from "next";
import CmsPublicPageView from "@/components/CmsPublicPageView";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === "disclaimer");
  return {
    title: page?.seo.metaTitle || "Disclaimer | Credit Help Center",
    description: page?.seo.metaDescription || "Credit Help Center Platform Disclaimer",
  };
}

export default function DisclaimerPage() {
  return <CmsPublicPageView slug="disclaimer" />;
}
