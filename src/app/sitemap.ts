import type { MetadataRoute } from "next";
import { ensureDatabaseReady } from "@/lib/db-store";
import { getSiteUrl } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getPublicSitePayload } from "@/lib/public-site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  await ensureDatabaseReady();
  const [{ services, pages, homepage }, publishedBlogs] = await Promise.all([
    getPublicSitePayload(false),
    prisma.blogPost.findMany({
      where: { status: "published", noIndex: false },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  if (!homepage.seo.noIndex) {
    entries.push({ url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 });
  }
  entries.push(
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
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

  for (const post of publishedBlogs) {
    entries.push({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "weekly",
      priority: 0.75,
    });
  }

  return entries;
}
