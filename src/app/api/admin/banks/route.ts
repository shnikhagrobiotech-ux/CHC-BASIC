import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { ensureDatabaseReady, formatDisplayDate, generatePrefixId, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

function toSlug(raw: string): string {
  return raw.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function mapBank(b: {
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
  websiteUrl: string;
  category: string;
  isVerifiedPartner: boolean;
  active: boolean;
  displayOrder: number;
  notes: string;
  updatedAt: Date;
}) {
  return {
    ...b,
    updatedAt: formatDisplayDate(b.updatedAt),
  };
}

export async function GET() {
  const guard = await requireAdminPermission([
    "banks.view",
    "banks.create",
    "banks.edit",
    "banks.publish",
  ]);
  if (!guard.ok) return guard.response;
  await ensureDatabaseReady();
  const rows = await prisma.bankDirectory.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ banks: rows.map(mapBank) });
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("banks.create");
  if (!guard.ok) return guard.response;

  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("banks.publish");
  const body = await request.json().catch(() => null);
  if ((body?.active === true || body?.isVerifiedPartner === true) && !canPublish) {
    return fail(
      "Forbidden: Missing banks.publish permission to publish or verify institutions.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }
  const name = String(body?.name ?? "").trim();
  const slug = toSlug(String(body?.slug || name));
  if (!name || !slug) return fail("Bank/NBFC name and valid slug are required.", 400);

  const exists = await prisma.bankDirectory.findUnique({ where: { slug } });
  if (exists) return fail(`Institution with slug "${slug}" already exists.`, 409);

  const count = await prisma.bankDirectory.count();
  const created = await prisma.bankDirectory.create({
    data: {
      id: generatePrefixId("bnk"),
      name,
      slug,
      logoUrl: String(body?.logoUrl ?? "/credit-help-center-logo.jpg").trim(),
      websiteUrl: String(body?.websiteUrl ?? "").trim(),
      category: ["Bank", "NBFC", "Card Issuer"].includes(body?.category) ? body.category : "Bank",
      isVerifiedPartner: canPublish ? Boolean(body?.isVerifiedPartner) : false,
      active: canPublish ? body?.active !== false : false,
      displayOrder: Number(body?.displayOrder) || count + 1,
      notes: String(body?.notes ?? "").trim(),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Product",
    entityId: created.id,
    action: "Created Bank Entry",
    summary: `Added ${created.name} (${created.category}, verified=${created.isVerifiedPartner}).`,
  });

  const rows = await prisma.bankDirectory.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ bank: mapBank(created), banks: rows.map(mapBank) });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission(["banks.edit", "banks.publish"]);
  if (!guard.ok) return guard.response;

  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("banks.publish");
  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const current = await prisma.bankDirectory.findUnique({ where: { id } });
  if (!current) return fail("Institution not found.", 404);

  if (
    ((typeof body?.active === "boolean" && body.active !== current.active) ||
      (typeof body?.isVerifiedPartner === "boolean" &&
        body.isVerifiedPartner !== current.isVerifiedPartner) ||
      current.active) &&
    !canPublish
  ) {
    return fail(
      "Forbidden: Missing banks.publish permission to modify or publish bank directory entries.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }

  const updated = await prisma.bankDirectory.update({
    where: { id },
    data: {
      name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
      logoUrl: typeof body?.logoUrl === "string" ? body.logoUrl.trim() : current.logoUrl,
      websiteUrl: typeof body?.websiteUrl === "string" ? body.websiteUrl.trim() : current.websiteUrl,
      category: ["Bank", "NBFC", "Card Issuer"].includes(body?.category) ? body.category : current.category,
      isVerifiedPartner:
        typeof body?.isVerifiedPartner === "boolean"
          ? body.isVerifiedPartner
          : current.isVerifiedPartner,
      active: typeof body?.active === "boolean" ? body.active : current.active,
      displayOrder:
        body?.displayOrder !== undefined ? Number(body.displayOrder) || current.displayOrder : current.displayOrder,
      notes: typeof body?.notes === "string" ? body.notes.trim() : current.notes,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Product",
    entityId: id,
    action: "Updated Bank Entry",
    summary: `Updated ${updated.name} (active=${updated.active}, verified=${updated.isVerifiedPartner}).`,
  });

  const rows = await prisma.bankDirectory.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ bank: mapBank(updated), banks: rows.map(mapBank) });
}

export async function DELETE(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("banks.delete");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.bankDirectory.findUnique({ where: { id } });
  if (!target) return fail("Institution not found.", 404);

  await prisma.bankDirectory.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Product",
    entityId: id,
    action: "Deleted Bank Entry",
    summary: `Deleted ${target.name}.`,
  });

  const rows = await prisma.bankDirectory.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ deletedId: id, banks: rows.map(mapBank) });
}
