import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calendar, Clock, Share2, User } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CustomerSupportWidget from "@/components/CustomerSupportWidget";
import { ensureDatabaseReady, formatDisplayDate } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { getPublicSitePayload } from "@/lib/public-site";
import { sanitizeRichHtml } from "@/lib/sanitize";

function extractHeadings(html: string): { id: string; text: string }[] {
  const matches = Array.from(html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gi));
  return matches.map((m, i) => {
    const clean = m[1].replace(/<[^>]*>/g, "").trim();
    const id = `sec-${i + 1}-${clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32)}`;
    return { id, text: clean };
  });
}

function injectHeadingIds(html: string, headings: { id: string; text: string }[]): string {
  let idx = 0;
  return html.replace(/<h2([^>]*)>(.*?)<\/h2>/gi, (_full, attrs, inner) => {
    const h = headings[idx++];
    if (!h) return `<h2${attrs}>${inner}</h2>`;
    return `<h2${attrs} id="${h.id}">${inner}</h2>`;
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  await ensureDatabaseReady();
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.status !== "published") {
    return { title: "Article Not Found | Credit Help Center" };
  }
  return {
    title: post.metaTitle || `${post.title} | Credit Help Center`,
    description: post.metaDescription || post.excerpt,
    robots: post.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      images: post.ogImage ? [post.ogImage] : undefined,
    },
  };
}

async function BlogPostInner({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  await ensureDatabaseReady();
  const { slug } = await params;

  const [{ navigation, settings }, post, related] = await Promise.all([
    getPublicSitePayload(false),
    prisma.blogPost.findUnique({ where: { slug } }),
    prisma.blogPost.findMany({
      where: { status: "published", slug: { not: slug } },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
  ]);

  if (!post || post.status !== "published") {
    notFound();
  }

  const sanitized = sanitizeRichHtml(post.contentHtml);
  const headings = extractHeadings(sanitized);
  const renderedHtml = injectHeadingIds(sanitized, headings);
  const wordCount = sanitized.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const publishedDate = formatDisplayDate(post.publishedAt ?? post.updatedAt);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar navigationProp={navigation} settingsProp={settings} />

      <main className="max-w-[1040px] w-full mx-auto px-4 sm:px-6 py-10 flex-1 space-y-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#525B6C] flex items-center gap-2">
          <Link href="/" className="hover:text-[#111827]">Home</Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-[#111827]">Blog</Link>
          <span>/</span>
          <span className="text-[#111827] font-medium truncate">{post.title}</span>
        </nav>

        <article className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-10 space-y-6">
          <div className="space-y-3 border-b border-slate-100 pb-6">
            <span className="inline-block text-xs font-mono text-[#0968D5]">{post.category}</span>
            <h1 className="text-2xl sm:text-4xl font-medium text-[#111827] tracking-[-0.02em] leading-tight">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="text-sm sm:text-base text-[#4B5565] leading-relaxed">{post.excerpt}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#525B6C] pt-1">
              <span className="inline-flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {post.author}</span>
              <span className="inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {publishedDate}</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {readingMinutes} min read</span>
            </div>
          </div>

          {headings.length > 0 && (
            <div className="bg-[#F5F7FA] rounded-xl border border-slate-900/[0.06] p-4 text-xs space-y-2">
              <div className="font-medium text-[#111827]">In this article</div>
              <ul className="space-y-1">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-[#0968D5] hover:underline">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className="prose prose-sm sm:prose-base max-w-none text-[#374151] space-y-4 [&_h2]:text-xl [&_h2]:font-medium [&_h2]:text-[#111827] [&_h2]:pt-3 [&_h3]:text-base [&_h3]:font-medium [&_h3]:text-[#111827] [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />

          <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B6C] hover:text-[#111827]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All articles</span>
            </Link>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 text-[#525B6C]">
                <Share2 className="w-3.5 h-3.5" /> Share:
              </span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(post.title)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#15803D] font-medium hover:underline"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`/blog/${post.slug}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0968D5] font-medium hover:underline"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </article>

        {/* Conversion CTA */}
        <section className="bg-[#11141C] text-white rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-medium">Need personalized financial assistance?</h2>
            <p className="text-xs text-[#A3A9B8]">
              Connect with Credit Help Center advisors for loan comparisons or credit guidance.
            </p>
          </div>
          <Link
            href="/enquiry"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-sm font-medium"
          >
            <span>Get Financial Assistance</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-medium text-[#111827]">Related articles</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/blog/${r.slug}`}
                  className="bg-white rounded-xl border border-slate-900/[0.08] p-4 hover:border-[#0968D5]/40 transition-colors"
                >
                  <span className="text-[11px] font-mono text-[#0968D5]">{r.category}</span>
                  <h3 className="text-sm font-medium text-[#111827] mt-1">{r.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer navigationProp={navigation} settingsProp={settings} />
      <CustomerSupportWidget />
    </div>
  );
}

export default function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FA]" />}>
      <BlogPostInner params={params} />
    </Suspense>
  );
}
