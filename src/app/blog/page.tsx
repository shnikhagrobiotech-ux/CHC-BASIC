import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BlogIndexClient, { type PublicBlogPost } from "@/components/BlogIndexClient";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";
import { ensureDatabaseReady, formatDisplayDate } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { getPublicSitePayload } from "@/lib/public-site";

export const metadata: Metadata = {
  title: "Financial Guides & Blog | Credit Help Center",
  description:
    "Read educational guides on credit scores, personal loans, home loans, business finance, credit cards, and EMI planning.",
};

function estimateReadingMinutes(html: string): number {
  const words = html.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

async function BlogListLoader() {
  await connection();
  await ensureDatabaseReady();

  const [{ navigation, settings }, rows] = await Promise.all([
    getPublicSitePayload(false),
    prisma.blogPost.findMany({
      where: { status: "published" },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    }),
  ]);

  const posts: PublicBlogPost[] = rows.map((b) => ({
    id: b.id,
    title: b.title,
    slug: b.slug,
    featuredImage: b.featuredImage,
    author: b.author,
    category: b.category,
    excerpt: b.excerpt,
    readingMinutes: estimateReadingMinutes(b.contentHtml),
    publishedAt: formatDisplayDate(b.publishedAt ?? b.updatedAt),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar navigationProp={navigation} settingsProp={settings} />

      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10 flex-1 space-y-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#525B6C] flex items-center gap-2">
          <Link href="/" className="hover:text-[#111827]">Home</Link>
          <span>/</span>
          <span className="text-[#111827] font-medium">Blog</span>
        </nav>

        <div className="bg-[#11141C] text-white rounded-2xl p-6 sm:p-10 border border-white/10">
          <span className="text-xs font-mono text-[#A3A9B8]">Credit Education &amp; Financial Guides</span>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] mt-2">
            Credit Help Center Blog
          </h1>
          <p className="text-sm text-[#A3A9B8] mt-2 max-w-2xl leading-relaxed">
            Clear, practical articles on loan terms, EMI planning, credit cards, and credit hygiene—written to help you make informed financial decisions.
          </p>
        </div>

        <BlogIndexClient posts={posts} />
      </main>

      <Footer navigationProp={navigation} settingsProp={settings} />
      <CustomerSupportWidget />
    </div>
  );
}

export default function BlogPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <BlogListLoader />
    </Suspense>
  );
}
