"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, Search } from "lucide-react";

export interface PublicBlogPost {
  id: string;
  title: string;
  slug: string;
  featuredImage: string;
  author: string;
  category: string;
  excerpt: string;
  readingMinutes: number;
  publishedAt: string;
}

const SUGGESTED_CATEGORIES = [
  "ALL",
  "Credit Score Education",
  "Personal Finance",
  "Personal Loans",
  "Business Finance",
  "Home Loans",
  "Credit Cards",
  "Financial Calculators",
];

export default function BlogIndexClient({ posts }: { posts: PublicBlogPost[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");

  const categories = useMemo(() => {
    const present = Array.from(new Set(posts.map((p) => p.category).filter(Boolean)));
    return Array.from(new Set([...SUGGESTED_CATEGORIES, ...present]));
  }, [posts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (category !== "ALL" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [posts, search, category]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <div className="space-y-8">
      {/* Search & Category Filter */}
      <div className="bg-white rounded-2xl border border-slate-900/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 px-3.5 h-10 rounded-xl border border-slate-200 bg-[#F5F7FA] w-full sm:max-w-sm">
            <Search className="w-4 h-4 text-[#525B6C]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles, topics, loan guides..."
              className="bg-transparent text-sm outline-none w-full text-[#111827]"
            />
          </div>
          <span className="text-xs text-[#525B6C]">
            {filtered.length} published article{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? "bg-[#111827] text-white"
                  : "bg-[#F5F7FA] text-[#4B5565] hover:bg-slate-200/70"
              }`}
            >
              {cat === "ALL" ? "All Topics" : cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-900/[0.08] p-12 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-[#0968D5] mx-auto" strokeWidth={1.5} />
          <h2 className="text-lg font-medium text-[#111827]">No published articles match your filter</h2>
          <p className="text-sm text-[#525B6C] max-w-md mx-auto">
            Try clearing your search or explore our financial services and calculators directly.
          </p>
          <div className="pt-2">
            <Link
              href="/enquiry"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0968D5] text-white text-sm font-medium"
            >
              <span>Get Financial Assistance</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <>
          {featured && (
            <Link
              href={`/blog/${featured.slug}`}
              className="block bg-white rounded-2xl border border-slate-900/[0.08] p-6 sm:p-8 hover:border-[#0968D5]/40 transition-colors"
            >
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#525B6C] mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#0968D5] font-medium">
                  Featured · {featured.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {featured.publishedAt}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {featured.readingMinutes} min read
                </span>
              </div>
              <h2 className="text-2xl font-medium text-[#111827] tracking-[-0.02em]">
                {featured.title}
              </h2>
              {featured.excerpt && (
                <p className="text-sm text-[#4B5565] mt-2 leading-relaxed max-w-3xl">
                  {featured.excerpt}
                </p>
              )}
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0968D5]">
                <span>Read article</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </Link>
          )}

          {rest.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="bg-white rounded-2xl border border-slate-900/[0.08] p-6 flex flex-col justify-between hover:border-[#0968D5]/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-[#525B6C]">
                      <span className="font-mono text-[#0968D5]">{post.category}</span>
                      <span>{post.readingMinutes} min read</span>
                    </div>
                    <h3 className="text-lg font-medium text-[#111827] leading-snug">{post.title}</h3>
                    {post.excerpt && (
                      <p className="text-xs text-[#4B5565] line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-[#525B6C]">
                    <span>{post.author}</span>
                    <span>{post.publishedAt}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
