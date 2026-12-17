import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import { generatePrefixId, readPagesFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { sanitizeRichHtml } from "@/lib/sanitize";

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const guard = await requireAdminPermission(["pages.edit", "pages.publish"]);
  if (!guard.ok) return guard.response;
  const pages = await readPagesFromDb(false);
  return ok({ pages });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminPermission("pages.edit");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("pages.publish");
  if (body?.status === "published" && !canPublish) {
    return fail("Forbidden: Missing pages.publish permission.", 403, "FORBIDDEN_PUBLISH");
  }
  const title = String(body?.title ?? "").trim();
  const slug = toSlug(String(body?.slug || title));
  if (!title || !slug) {
    return fail("Page title and valid slug are required.", 400);
  }

  const conflict = await prisma.page.findUnique({ where: { slug } });
  if (conflict) {
    return fail(`A page with slug "${slug}" already exists.`, 409);
  }

  const created = await prisma.page.create({
    data: {
      id: generatePrefixId("pg"),
      title,
      slug,
      pageType: String(body?.pageType || "custom"),
      summary: String(body?.summary ?? "").trim(),
      contentHtml: sanitizeRichHtml(String(body?.contentHtml ?? "<p>New page content.</p>")),
      status: body?.status === "draft" ? "draft" : "published",
      metaTitle: String(body?.seo?.metaTitle ?? `${title} | Credit Help Center`).trim(),
      metaDescription: String(body?.seo?.metaDescription ?? body?.summary ?? title).trim(),
      canonicalUrl: `/${slug}`,
      ogImage: String(body?.seo?.ogImage ?? "/credit-help-center-logo.jpg").trim(),
      noIndex: Boolean(body?.seo?.noIndex),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Page",
    entityId: created.id,
    action: "Created Page",
    summary: `Added page "${created.title}" (/${created.slug}, ${created.status}).`,
  });

  const pages = await readPagesFromDb(false);
  return ok({ page: pages.find((p) => p.id === created.id), pages });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminPermission(["pages.edit", "pages.publish"]);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("pages.publish");
  if (body?.status === "published" && !canPublish) {
    return fail("Forbidden: Missing pages.publish permission.", 403, "FORBIDDEN_PUBLISH");
  }
  const id = String(body?.id ?? "");
  const current = await prisma.page.findUnique({ where: { id } });
  if (!current) {
    return fail("Page not found.", 404);
  }

  const nextSlug = body?.slug ? toSlug(String(body.slug)) : current.slug;
  if (nextSlug !== current.slug) {
    const conflict = await prisma.page.findUnique({ where: { slug: nextSlug } });
    if (conflict && conflict.id !== id) {
      return fail(`Slug "${nextSlug}" is already in use.`, 409);
    }
  }

  const prevSlugs = JSON.parse(current.previousSlugsJson || "[]") as string[];
  if (nextSlug !== current.slug && !prevSlugs.includes(current.slug)) {
    prevSlugs.push(current.slug);
  }

  const updated = await prisma.page.update({
    where: { id },
    data: {
      title: typeof body?.title === "string" && body.title.trim() ? body.title.trim() : current.title,
      slug: nextSlug,
      pageType: body?.pageType ?? current.pageType,
      summary: typeof body?.summary === "string" ? body.summary.trim() : current.summary,
      contentHtml:
        typeof body?.contentHtml === "string"
          ? sanitizeRichHtml(body.contentHtml)
          : current.contentHtml,
      status: body?.status === "draft" || body?.status === "published" ? body.status : current.status,
      metaTitle: body?.seo?.metaTitle ?? current.metaTitle,
      metaDescription: body?.seo?.metaDescription ?? current.metaDescription,
      canonicalUrl: `/${nextSlug}`,
      ogImage: body?.seo?.ogImage ?? current.ogImage,
      noIndex: typeof body?.seo?.noIndex === "boolean" ? body.seo.noIndex : current.noIndex,
      previousSlugsJson: JSON.stringify(prevSlugs),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Page",
    entityId: id,
    action: "Updated Page",
    summary: `Updated "${updated.title}" (status=${updated.status}).`,
  });

  const pages = await readPagesFromDb(false);
  return ok({ page: pages.find((p) => p.id === id), pages });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminPermission("pages.publish");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.page.findUnique({ where: { id } });
  if (!target) {
    return fail("Page not found.", 404);
  }
  if (["about", "contact", "privacy-policy", "terms", "disclaimer"].includes(target.slug)) {
    return fail("Core informational pages cannot be deleted; set status to draft instead.", 400);
  }

  await prisma.page.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Page",
    entityId: id,
    action: "Deleted Page",
    summary: `Deleted page "${target.title}".`,
  });

  const pages = await readPagesFromDb(false);
  return ok({ deletedId: id, pages });
}
