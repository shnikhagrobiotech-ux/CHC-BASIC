import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { ensureDatabaseReady, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdminPermission(["seo.edit", "seo.publish"]);
  if (!guard.ok) return guard.response;
  await ensureDatabaseReady();

  const [setting, services, pages, blogs] = await Promise.all([
    prisma.websiteSetting.findUnique({ where: { id: "default" } }),
    prisma.service.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.page.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } }),
  ]);

  return ok({
    defaults: {
      defaultMetaTitle: setting?.defaultMetaTitle ?? "",
      defaultMetaDescription: setting?.defaultMetaDescription ?? "",
    },
    entries: [
      ...services.map((s) => ({
        kind: "Service" as const,
        id: s.id,
        title: s.name,
        path: `/services/${s.slug}`,
        metaTitle: s.metaTitle,
        metaDescription: s.metaDescription,
        noIndex: s.noIndex,
      })),
      ...pages.map((p) => ({
        kind: "Page" as const,
        id: p.id,
        title: p.title,
        path: ["about", "contact", "privacy-policy", "terms", "disclaimer"].includes(p.slug)
          ? `/${p.slug}`
          : `/pages/${p.slug}`,
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescription,
        noIndex: p.noIndex,
      })),
      ...blogs.map((b) => ({
        kind: "Blog" as const,
        id: b.id,
        title: b.title,
        path: `/blog/${b.slug}`,
        metaTitle: b.metaTitle,
        metaDescription: b.metaDescription,
        noIndex: b.noIndex,
      })),
    ],
  });
}

export async function PUT(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("seo.publish");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const defaultMetaTitle = String(body?.defaultMetaTitle ?? "").trim();
  const defaultMetaDescription = String(body?.defaultMetaDescription ?? "").trim();
  if (!defaultMetaTitle) return fail("Default meta title is required.", 400);

  await prisma.websiteSetting.update({
    where: { id: "default" },
    data: { defaultMetaTitle, defaultMetaDescription },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Settings",
    entityId: "seo-defaults",
    action: "Updated SEO Defaults",
    summary: `Updated global SEO defaults.`,
  });

  return ok({ defaultMetaTitle, defaultMetaDescription });
}
