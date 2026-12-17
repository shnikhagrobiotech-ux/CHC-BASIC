import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import {
  ensureDatabaseReady,
  formatDisplayDate,
  generatePrefixId,
  writeAuditLog,
} from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { sanitizeRichHtml } from "@/lib/sanitize";

function toSlug(raw: string): string {
  return raw.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function normalizeBlogStatus(raw: unknown): string | null {
  const val = String(raw ?? "").trim().toLowerCase();
  if (val === "draft" || val === "pending_review" || val === "published" || val === "archived") {
    return val;
  }
  return null;
}

function mapBlog(b: {
  id: string;
  title: string;
  slug: string;
  featuredImage: string;
  author: string;
  category: string;
  excerpt: string;
  contentHtml: string;
  status: string;
  reviewComment: string;
  publishedAt: Date | null;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogImage: string;
  noIndex: boolean;
  updatedAt: Date;
}) {
  return {
    id: b.id,
    title: b.title,
    slug: b.slug,
    featuredImage: b.featuredImage,
    author: b.author,
    category: b.category,
    excerpt: b.excerpt,
    contentHtml: b.contentHtml,
    status: b.status,
    reviewComment: b.reviewComment,
    publishedAt: b.publishedAt ? formatDisplayDate(b.publishedAt) : "",
    seo: {
      metaTitle: b.metaTitle,
      metaDescription: b.metaDescription,
      canonicalUrl: b.canonicalUrl,
      ogImage: b.ogImage,
      noIndex: b.noIndex,
    },
    updatedAt: formatDisplayDate(b.updatedAt),
  };
}

export async function GET() {
  const guard = await requireAdminPermission(["blogs.create", "blogs.edit", "blogs.publish"]);
  if (!guard.ok) return guard.response;
  await ensureDatabaseReady();
  const rows = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return ok({ blogs: rows.map(mapBlog) });
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("blogs.create");
  if (!guard.ok) return guard.response;

  const s = guard.session;
  const canPublish = s.isSuperAdmin || s.permissions.includes("blogs.publish");
  const body = await request.json().catch(() => null);
  const title = String(body?.title ?? "").trim();
  const slug = toSlug(String(body?.slug || title));
  if (!title || !slug) return fail("Blog title and valid slug are required.", 400);

  const requestedStatus = normalizeBlogStatus(body?.status) ?? "draft";
  if ((requestedStatus === "published" || requestedStatus === "archived") && !canPublish) {
    return fail(
      "Forbidden: Content creators cannot publish or archive directly. Submit for review instead.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }

  const conflict = await prisma.blogPost.findUnique({ where: { slug } });
  if (conflict) return fail(`A blog post with slug "${slug}" already exists.`, 409);

  const created = await prisma.blogPost.create({
    data: {
      id: generatePrefixId("blg"),
      title,
      slug,
      featuredImage: String(body?.featuredImage ?? "/credit-help-center-logo.jpg").trim(),
      author: String(body?.author ?? s.displayName).trim(),
      category: String(body?.category ?? "Credit Score Education").trim(),
      excerpt: String(body?.excerpt ?? "").trim(),
      contentHtml: sanitizeRichHtml(String(body?.contentHtml ?? "<p>Article content.</p>")),
      status: requestedStatus,
      submittedById: s.adminUserId,
      reviewedById: requestedStatus === "published" ? s.adminUserId : null,
      publishedAt: requestedStatus === "published" ? new Date() : null,
      metaTitle: String(body?.seo?.metaTitle ?? `${title} | Credit Help Center`).trim(),
      metaDescription: String(body?.seo?.metaDescription ?? body?.excerpt ?? title).trim(),
      canonicalUrl: `/blog/${slug}`,
      ogImage: String(body?.featuredImage ?? "/credit-help-center-logo.jpg").trim(),
      noIndex: Boolean(body?.seo?.noIndex),
    },
  });

  await writeAuditLog({
    actor: s.displayName,
    adminUserId: s.adminUserId,
    entityType: "Page",
    entityId: created.id,
    action: "Created Blog Post",
    summary: `Created blog "${created.title}" (${created.status}).`,
  });

  const rows = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return ok({ blog: mapBlog(created), blogs: rows.map(mapBlog) });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission(["blogs.edit", "blogs.publish"]);
  if (!guard.ok) return guard.response;

  const s = guard.session;
  const canPublish = s.isSuperAdmin || s.permissions.includes("blogs.publish");

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const current = await prisma.blogPost.findUnique({ where: { id } });
  if (!current) return fail("Blog post not found.", 404);

  const nextStatus = normalizeBlogStatus(body?.status) ?? current.status;
  if (
    (nextStatus === "published" || nextStatus === "archived") &&
    nextStatus !== current.status &&
    !canPublish
  ) {
    return fail(
      "Forbidden: Missing blogs.publish permission. Submit the draft for review.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }

  const nextSlug = body?.slug ? toSlug(String(body.slug)) : current.slug;
  if (nextSlug !== current.slug) {
    const conflict = await prisma.blogPost.findUnique({ where: { slug: nextSlug } });
    if (conflict && conflict.id !== id) return fail(`Slug "${nextSlug}" already in use.`, 409);
  }

  const updated = await prisma.blogPost.update({
    where: { id },
    data: {
      title: typeof body?.title === "string" && body.title.trim() ? body.title.trim() : current.title,
      slug: nextSlug,
      featuredImage:
        typeof body?.featuredImage === "string" ? body.featuredImage.trim() : current.featuredImage,
      author: typeof body?.author === "string" ? body.author.trim() : current.author,
      category: typeof body?.category === "string" ? body.category.trim() : current.category,
      excerpt: typeof body?.excerpt === "string" ? body.excerpt.trim() : current.excerpt,
      contentHtml:
        typeof body?.contentHtml === "string"
          ? sanitizeRichHtml(body.contentHtml)
          : current.contentHtml,
      status: nextStatus,
      reviewComment:
        typeof body?.reviewComment === "string" && canPublish
          ? body.reviewComment.trim().slice(0, 400)
          : current.reviewComment,
      reviewedById:
        (nextStatus === "published" || nextStatus === "draft") && body?.reviewComment && canPublish
          ? s.adminUserId
          : current.reviewedById,
      publishedAt:
        nextStatus === "published" && !current.publishedAt ? new Date() : current.publishedAt,
      metaTitle: body?.seo?.metaTitle ?? current.metaTitle,
      metaDescription: body?.seo?.metaDescription ?? current.metaDescription,
      canonicalUrl: `/blog/${nextSlug}`,
      ogImage: body?.seo?.ogImage ?? current.ogImage,
      noIndex: typeof body?.seo?.noIndex === "boolean" ? body.seo.noIndex : current.noIndex,
    },
  });

  await writeAuditLog({
    actor: s.displayName,
    adminUserId: s.adminUserId,
    entityType: "Page",
    entityId: id,
    action: nextStatus === "published" ? "Published Blog Post" : "Updated Blog Post",
    summary: `Updated blog "${updated.title}" (status=${updated.status}).`,
  });

  const rows = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return ok({ blog: mapBlog(updated), blogs: rows.map(mapBlog) });
}

export async function DELETE(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("blogs.publish");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.blogPost.findUnique({ where: { id } });
  if (!target) return fail("Blog post not found.", 404);

  await prisma.blogPost.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Page",
    entityId: id,
    action: "Deleted Blog Post",
    summary: `Deleted blog "${target.title}".`,
  });

  const rows = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return ok({ deletedId: id, blogs: rows.map(mapBlog) });
}
