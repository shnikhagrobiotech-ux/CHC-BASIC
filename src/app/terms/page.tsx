import type { Metadata } from "next";
import CmsPublicPageView from "@/components/CmsPublicPageView";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === "terms");
  return {
    title: page?.seo.metaTitle || "Terms & Conditions | Credit Help Center",
    description: page?.seo.metaDescription || "Credit Help Center Terms & Conditions",
  };
}

export default function TermsPage() {
  return <CmsPublicPageView slug="terms" />;
}
