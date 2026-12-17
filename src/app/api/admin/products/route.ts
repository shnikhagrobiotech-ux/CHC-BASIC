import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { FinancialProduct } from "@/lib/types";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({
    products: [...db.products].sort((a, b) => a.displayOrder - b.displayOrder),
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const lenderName = String(body?.lenderName ?? "").trim();
  if (!name || !lenderName) {
    return fail("Product name and lender name are required.", 400);
  }

  const db = getDb();
  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const product: FinancialProduct = {
    id: generateId("prod"),
    name,
    category: body?.category || "Personal Loan",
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
    active: body?.active !== false,
    displayOrder: Number(body?.displayOrder) || db.products.length + 1,
    updatedAt: todayStr,
  };

  db.products.push(product);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Product",
    entityId: product.id,
    action: "Created Product",
    summary: `Added product "${product.name}" (${product.category}).`,
  });
  saveDb(db);
  return ok({ product, products: db.products });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    return fail("Product not found.", 404);
  }

  const current = db.products[idx];
  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  db.products[idx] = {
    ...current,
    name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
    category: body?.category ?? current.category,
    lenderName:
      typeof body?.lenderName === "string" && body.lenderName.trim()
        ? body.lenderName.trim()
        : current.lenderName,
    lenderLogo: typeof body?.lenderLogo === "string" ? body.lenderLogo.trim() : current.lenderLogo,
    productImage:
      typeof body?.productImage === "string" ? body.productImage.trim() : current.productImage,
    description: typeof body?.description === "string" ? body.description.trim() : current.description,
    interestRateOrApr:
      typeof body?.interestRateOrApr === "string"
        ? body.interestRateOrApr.trim()
        : current.interestRateOrApr,
    fees: typeof body?.fees === "string" ? body.fees.trim() : current.fees,
    eligibilityInfo:
      typeof body?.eligibilityInfo === "string" ? body.eligibilityInfo.trim() : current.eligibilityInfo,
    termsAndConditions:
      typeof body?.termsAndConditions === "string"
        ? body.termsAndConditions.trim()
        : current.termsAndConditions,
    ctaLabel: typeof body?.ctaLabel === "string" ? body.ctaLabel.trim() : current.ctaLabel,
    externalUrl: typeof body?.externalUrl === "string" ? body.externalUrl.trim() : current.externalUrl,
    featured: typeof body?.featured === "boolean" ? body.featured : current.featured,
    active: typeof body?.active === "boolean" ? body.active : current.active,
    displayOrder:
      body?.displayOrder !== undefined ? Number(body.displayOrder) || current.displayOrder : current.displayOrder,
    updatedAt: todayStr,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Product",
    entityId: id,
    action: "Updated Product",
    summary: `Updated product "${db.products[idx].name}" (active=${db.products[idx].active}, featured=${db.products[idx].featured}).`,
  });
  saveDb(db);
  return ok({ product: db.products[idx], products: db.products });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const target = db.products.find((p) => p.id === id);
  if (!target) {
    return fail("Product not found.", 404);
  }
  db.products = db.products.filter((p) => p.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Product",
    entityId: id,
    action: "Deleted Product",
    summary: `Removed product "${target.name}".`,
  });
  saveDb(db);
  return ok({ deletedId: id, products: db.products });
}
