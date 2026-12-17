import type { Metadata } from "next";
import CmsPublicPageView from "@/components/CmsPublicPageView";
import { getPublicSitePayload } from "@/lib/public-site";

export async function generateMetadata(): Promise<Metadata> {
  const { pages } = await getPublicSitePayload(false);
  const page = pages.find((p) => p.slug === "contact");
  return {
    title: page?.seo.metaTitle || "Contact Us | Credit Help Center",
    description: page?.seo.metaDescription || "Contact Credit Help Center",
  };
}

export default function ContactPage() {
  return <CmsPublicPageView slug="contact" />;
}
