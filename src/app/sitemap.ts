import type { MetadataRoute } from "next";
import { getPublicSitePayload } from "@/lib/public-site";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3010";
  const { services, pages, homepage } = getPublicSitePayload(false);
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  if (!homepage.seo.noIndex) {
    entries.push({ url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 });
  }
  entries.push(
    { url: `${baseUrl}/calculators`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/enquiry`, lastModified: now, changeFrequency: "weekly", priority: 0.8 }
  );

  for (const srv of services) {
    if (!srv.seo.noIndex) {
      entries.push({
        url: `${baseUrl}/services/${srv.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
      });
    }
  }

  for (const pg of pages) {
    if (pg.status === "published" && !pg.seo.noIndex) {
      const path = ["about", "contact", "privacy-policy", "terms", "disclaimer"].includes(pg.slug)
        ? `/${pg.slug}`
        : `/pages/${pg.slug}`;
      entries.push({
        url: `${baseUrl}${path}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
