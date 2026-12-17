import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { CmsPage } from "@/lib/types";

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ pages: db.pages });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const title = String(body?.title ?? "").trim();
  const slug = toSlug(String(body?.slug || title));
  if (!title || !slug) {
    return fail("Page title and valid slug are required.", 400);
  }

  const db = getDb();
  if (db.pages.some((p) => p.slug === slug)) {
    return fail(`A page with slug "${slug}" already exists.`, 409);
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const page: CmsPage = {
    id: generateId("pg"),
    title,
    slug,
    pageType: body?.pageType || "custom",
    summary: String(body?.summary ?? "").trim(),
    contentHtml: sanitizeRichHtml(String(body?.contentHtml ?? "<p>New page content.</p>")),
    status: body?.status === "draft" ? "draft" : "published",
    seo: {
      metaTitle: String(body?.seo?.metaTitle ?? `${title} | Credit Help Center`).trim(),
      metaDescription: String(body?.seo?.metaDescription ?? body?.summary ?? title).trim(),
      canonicalUrl: `/${slug}`,
      ogImage: String(body?.seo?.ogImage ?? "/credit-help-center-logo.jpg").trim(),
      noIndex: Boolean(body?.seo?.noIndex),
    },
    updatedAt: todayStr,
  };

  db.pages.push(page);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Page",
    entityId: page.id,
    action: "Created Page",
    summary: `Added page "${page.title}" (/${page.slug}, ${page.status}).`,
  });
  saveDb(db);
  return ok({ page, pages: db.pages });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.pages.findIndex((p) => p.id === id);
  if (idx === -1) {
    return fail("Page not found.", 404);
  }

  const current = db.pages[idx];
  const nextSlug = body?.slug ? toSlug(String(body.slug)) : current.slug;
  if (nextSlug !== current.slug && db.pages.some((p) => p.slug === nextSlug && p.id !== id)) {
    return fail(`Slug "${nextSlug}" is already in use.`, 409);
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  db.pages[idx] = {
    ...current,
    title: typeof body?.title === "string" && body.title.trim() ? body.title.trim() : current.title,
    slug: nextSlug,
    pageType: body?.pageType ?? current.pageType,
    summary: typeof body?.summary === "string" ? body.summary.trim() : current.summary,
    contentHtml:
      typeof body?.contentHtml === "string"
        ? sanitizeRichHtml(body.contentHtml)
        : current.contentHtml,
    status: body?.status === "draft" || body?.status === "published" ? body.status : current.status,
    seo: body?.seo ? { ...current.seo, ...body.seo, canonicalUrl: `/${nextSlug}` } : current.seo,
    updatedAt: todayStr,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Page",
    entityId: id,
    action: "Updated Page",
    summary: `Updated "${db.pages[idx].title}" (status=${db.pages[idx].status}).`,
  });
  saveDb(db);
  return ok({ page: db.pages[idx], pages: db.pages });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const target = db.pages.find((p) => p.id === id);
  if (!target) {
    return fail("Page not found.", 404);
  }
  if (["about", "contact", "privacy-policy", "terms", "disclaimer"].includes(target.slug)) {
    return fail("Core compliance/company pages can be set to draft, not permanently deleted.", 400);
  }
  db.pages = db.pages.filter((p) => p.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Page",
    entityId: id,
    action: "Deleted Page",
    summary: `Deleted page "${target.title}".`,
  });
  saveDb(db);
  return ok({ deletedId: id, pages: db.pages });
}
