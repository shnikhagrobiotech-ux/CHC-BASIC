import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import { generatePrefixId, readProductsFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdminPermission([
    "products.view",
    "products.create",
    "products.edit",
    "products.publish",
  ]);
  if (!guard.ok) return guard.response;
  const products = await readProductsFromDb(false);
  return ok({ products });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminPermission("products.create");
  if (!guard.ok) return guard.response;

  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("products.publish");
  const body = await request.json().catch(() => null);
  if (body?.active === true && !canPublish) {
    return fail(
      "Forbidden: Missing products.publish permission. Save as inactive draft first.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }
  const name = String(body?.name ?? "").trim();
  const lenderName = String(body?.lenderName ?? "").trim();
  if (!name || !lenderName) {
    return fail("Product name and lender name are required.", 400);
  }

  const count = await prisma.financialProduct.count();
  const created = await prisma.financialProduct.create({
    data: {
      id: generatePrefixId("prod"),
      name,
      category: String(body?.category || "Personal Loan"),
      lenderName,
      lenderLogo: String(body?.lenderLogo ?? "/credit-help-center-logo.jpg").trim(),
      productImage: String(body?.productImage ?? "/credit-help-center-logo.jpg").trim(),
      description: String(body?.description ?? "").trim() || `Informational listing for ${name}.`,
      interestRateOrApr: String(body?.interestRateOrApr ?? "Illustrative").trim(),
      fees: String(body?.fees ?? "As applicable").trim(),
      eligibilityInfo: String(body?.eligibilityInfo ?? "Standard income and KYC rules apply.").trim(),
      termsAndConditions: String(body?.termsAndConditions ?? "Subject to formal lender review.").trim(),
      ctaLabel: String(body?.ctaLabel ?? "Enquire Now").trim(),
      externalUrl: String(body?.externalUrl ?? "/enquiry").trim(),
      featured: Boolean(body?.featured),
      active: canPublish ? body?.active !== false : false,
      displayOrder: Number(body?.displayOrder) || count + 1,
      lastVerifiedAt: new Date(),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Product",
    entityId: created.id,
    action: "Created Product",
    summary: `Added product "${created.name}" (${created.category}).`,
  });

  const products = await readProductsFromDb(false);
  return ok({ product: products.find((p) => p.id === created.id), products });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminPermission(["products.edit", "products.publish"]);
  if (!guard.ok) return guard.response;

  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("products.publish");
  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const current = await prisma.financialProduct.findUnique({ where: { id } });
  if (!current) {
    return fail("Product not found.", 404);
  }

  if (
    ((typeof body?.active === "boolean" && body.active !== current.active) || current.active) &&
    !canPublish
  ) {
    return fail(
      "Forbidden: Missing products.publish permission to modify or publish live products.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }

  const nextActive = typeof body?.active === "boolean" ? body.active : current.active;
  const updated = await prisma.financialProduct.update({
    where: { id },
    data: {
      name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
      category: body?.category ?? current.category,
      lenderName:
        typeof body?.lenderName === "string" && body.lenderName.trim()
          ? body.lenderName.trim()
          : current.lenderName,
      lenderLogo: typeof body?.lenderLogo === "string" ? body.lenderLogo.trim() : current.lenderLogo,
      productImage:
        typeof body?.productImage === "string" ? body.productImage.trim() : current.productImage,
      description:
        typeof body?.description === "string" ? body.description.trim() : current.description,
      interestRateOrApr:
        typeof body?.interestRateOrApr === "string"
          ? body.interestRateOrApr.trim()
          : current.interestRateOrApr,
      fees: typeof body?.fees === "string" ? body.fees.trim() : current.fees,
      eligibilityInfo:
        typeof body?.eligibilityInfo === "string"
          ? body.eligibilityInfo.trim()
          : current.eligibilityInfo,
      termsAndConditions:
        typeof body?.termsAndConditions === "string"
          ? body.termsAndConditions.trim()
          : current.termsAndConditions,
      ctaLabel: typeof body?.ctaLabel === "string" ? body.ctaLabel.trim() : current.ctaLabel,
      externalUrl:
        typeof body?.externalUrl === "string" ? body.externalUrl.trim() : current.externalUrl,
      featured: typeof body?.featured === "boolean" ? body.featured : current.featured,
      active: nextActive,
      displayOrder:
        body?.displayOrder !== undefined
          ? Number(body.displayOrder) || current.displayOrder
          : current.displayOrder,
      lastVerifiedAt: new Date(),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Product",
    entityId: id,
    action: "Updated Product",
    summary: `Updated "${updated.name}" (active=${updated.active}, featured=${updated.featured}).`,
  });

  const products = await readProductsFromDb(false);
  return ok({ product: products.find((p) => p.id === id), products });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminPermission("products.delete");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.financialProduct.findUnique({ where: { id } });
  if (!target) {
    return fail("Product not found.", 404);
  }

  await prisma.financialProduct.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Product",
    entityId: id,
    action: "Deleted Product",
    summary: `Deleted product "${target.name}".`,
  });

  const products = await readProductsFromDb(false);
  return ok({ deletedId: id, products });
}
