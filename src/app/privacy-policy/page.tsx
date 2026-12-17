import type { Metadata } from "next";
import CmsPublicPageView from "@/components/CmsPublicPageView";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === "privacy-policy");
  return {
    title: page?.seo.metaTitle || "Privacy Policy | Credit Help Center",
    description: page?.seo.metaDescription || "Credit Help Center Privacy Policy",
  };
}

export default function PrivacyPolicyPage() {
  return <CmsPublicPageView slug="privacy-policy" />;
}
