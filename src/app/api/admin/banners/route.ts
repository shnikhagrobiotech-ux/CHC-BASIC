import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import { generatePrefixId, readBannersFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdminPermission(["banners.edit", "banners.publish"]);
  if (!guard.ok) return guard.response;
  const banners = await readBannersFromDb(false);
  return ok({ banners });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminPermission("banners.edit");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("banners.publish");
  const wantActive = body?.active === true && canPublish;
  const title = String(body?.title ?? "").trim();
  if (!title) {
    return fail("Banner title is required.", 400);
  }

  const count = await prisma.banner.count();
  const highlights = Array.isArray(body?.highlights)
    ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
    : ["Transparent terms", "Callback support"];

  const created = await prisma.banner.create({
    data: {
      id: generatePrefixId("ban"),
      eyebrow: String(body?.eyebrow ?? "Featured Announcement").trim(),
      title,
      description: String(body?.description ?? "").trim(),
      desktopImage: String(body?.desktopImage ?? "/credit-help-center-logo.jpg").trim(),
      mobileImage: String(
        body?.mobileImage ?? body?.desktopImage ?? "/credit-help-center-logo.jpg"
      ).trim(),
      ctaLabel: String(body?.ctaLabel ?? "Learn More").trim(),
      destinationUrl: String(body?.destinationUrl ?? "/enquiry").trim(),
      highlightsJson: JSON.stringify(highlights),
      displayOrder: Number(body?.displayOrder) || count + 1,
      active: wantActive,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Banner",
    entityId: created.id,
    action: "Created Banner",
    summary: `Added banner "${created.title}" (active=${created.active}).`,
  });

  const banners = await readBannersFromDb(false);
  return ok({ banner: banners.find((b) => b.id === created.id), banners });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminPermission(["banners.edit", "banners.publish"]);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("banners.publish");
  if (typeof body?.active === "boolean" && !canPublish) {
    return fail("Forbidden: Missing banners.publish permission.", 403, "FORBIDDEN_PUBLISH");
  }
  const id = String(body?.id ?? "");
  const current = await prisma.banner.findUnique({ where: { id } });
  if (!current) {
    return fail("Banner not found.", 404);
  }

  const updated = await prisma.banner.update({
    where: { id },
    data: {
      eyebrow: typeof body?.eyebrow === "string" ? body.eyebrow.trim() : current.eyebrow,
      title: typeof body?.title === "string" && body.title.trim() ? body.title.trim() : current.title,
      description:
        typeof body?.description === "string" ? body.description.trim() : current.description,
      desktopImage:
        typeof body?.desktopImage === "string" ? body.desktopImage.trim() : current.desktopImage,
      mobileImage:
        typeof body?.mobileImage === "string" ? body.mobileImage.trim() : current.mobileImage,
      ctaLabel: typeof body?.ctaLabel === "string" ? body.ctaLabel.trim() : current.ctaLabel,
      destinationUrl:
        typeof body?.destinationUrl === "string"
          ? body.destinationUrl.trim()
          : current.destinationUrl,
      highlightsJson: Array.isArray(body?.highlights)
        ? JSON.stringify(body.highlights)
        : current.highlightsJson,
      displayOrder:
        body?.displayOrder !== undefined
          ? Number(body.displayOrder) || current.displayOrder
          : current.displayOrder,
      active: typeof body?.active === "boolean" ? body.active : current.active,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Banner",
    entityId: id,
    action: "Updated Banner",
    summary: `Updated banner "${updated.title}" (active=${updated.active}).`,
  });

  const banners = await readBannersFromDb(false);
  return ok({ banner: banners.find((b) => b.id === id), banners });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminPermission("banners.publish");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.banner.findUnique({ where: { id } });
  if (!target) {
    return fail("Banner not found.", 404);
  }

  await prisma.banner.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Banner",
    entityId: id,
    action: "Deleted Banner",
    summary: `Removed banner "${target.title}".`,
  });

  const banners = await readBannersFromDb(false);
  return ok({ deletedId: id, banners });
}
