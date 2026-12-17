import type { Metadata } from "next";
import CmsPublicPageView from "@/components/CmsPublicPageView";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === "about");
  return {
    title: page?.seo.metaTitle || "About Us | Credit Help Center",
    description: page?.seo.metaDescription || "About Credit Help Center",
  };
}

export default function AboutPage() {
  return <CmsPublicPageView slug="about" />;
}
