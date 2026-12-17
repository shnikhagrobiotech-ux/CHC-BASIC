import type { MetadataRoute } from "next";
import { getSiteUrl, isStagingMode } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (isStagingMode()) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/login", "/signup", "/myaccount", "/myaccount/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
