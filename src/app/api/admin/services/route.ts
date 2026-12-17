import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { FinancialService } from "@/lib/types";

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
  return ok({
    services: [...db.services].sort((a, b) => a.displayOrder - b.displayOrder),
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const slug = toSlug(String(body?.slug || name));
  if (!name || !slug) {
    return fail("Service name and valid URL slug are required.", 400);
  }

  const db = getDb();
  if (db.services.some((s) => s.slug === slug)) {
    return fail(`A service with slug "${slug}" already exists.`, 409);
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const service: FinancialService = {
    id: generateId("srv"),
    name,
    category: body?.category || "Loans",
    slug,
    icon: body?.icon || "banknote",
    featuredImage: String(body?.featuredImage ?? "/credit-help-center-logo.jpg").trim(),
    shortDescription:
      String(body?.shortDescription ?? "").trim() || `Explore ${name} terms and submit a callback enquiry.`,
    detailedDescription:
      String(body?.detailedDescription ?? "").trim() || `Detailed overview and guidance for ${name}.`,
    benefits: Array.isArray(body?.benefits)
      ? body.benefits.map((b: unknown) => String(b).trim()).filter(Boolean)
      : ["Transparent rate and fee checklist", "Human advisor callback"],
    eligibilityInfo:
      String(body?.eligibilityInfo ?? "").trim() || "Available to eligible applicants upon lender review.",
    requiredDocuments: Array.isArray(body?.requiredDocuments)
      ? body.requiredDocuments.map((d: unknown) => String(d).trim()).filter(Boolean)
      : ["Standard KYC verification (submitted only during formal lender stage)"],
    faqs: Array.isArray(body?.faqs) ? body.faqs : [],
    ctaLabel: String(body?.ctaLabel ?? `Enquire about ${name}`).trim(),
    ctaDestination:
      String(body?.ctaDestination ?? `/enquiry?service=${encodeURIComponent(name)}`).trim(),
    displayOrder: Number(body?.displayOrder) || db.services.length + 1,
    active: body?.active !== false,
    seo: {
      metaTitle: String(body?.seo?.metaTitle ?? `${name} | Credit Help Center`).trim(),
      metaDescription:
        String(body?.seo?.metaDescription ?? body?.shortDescription ?? `Learn about ${name} at Credit Help Center.`).trim(),
      canonicalUrl: `/services/${slug}`,
      ogImage: String(body?.featuredImage ?? "/credit-help-center-logo.jpg").trim(),
      noIndex: Boolean(body?.seo?.noIndex),
    },
    updatedAt: todayStr,
  };

  db.services.push(service);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Service",
    entityId: service.id,
    action: "Created Service",
    summary: `Added service "${service.name}" (/services/${service.slug}, active=${service.active}).`,
  });
  saveDb(db);
  return ok({ service, services: db.services });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.services.findIndex((s) => s.id === id);
  if (idx === -1) {
    return fail("Service not found.", 404);
  }

  const current = db.services[idx];
  const nextSlug = body?.slug ? toSlug(String(body.slug)) : current.slug;
  if (nextSlug !== current.slug && db.services.some((s) => s.slug === nextSlug && s.id !== id)) {
    return fail(`Slug "${nextSlug}" is already in use.`, 409);
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  db.services[idx] = {
    ...current,
    name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
    category: body?.category ?? current.category,
    slug: nextSlug,
    icon: body?.icon ?? current.icon,
    featuredImage:
      typeof body?.featuredImage === "string" ? body.featuredImage.trim() : current.featuredImage,
    shortDescription:
      typeof body?.shortDescription === "string" ? body.shortDescription.trim() : current.shortDescription,
    detailedDescription:
      typeof body?.detailedDescription === "string"
        ? body.detailedDescription.trim()
        : current.detailedDescription,
    benefits: Array.isArray(body?.benefits) ? body.benefits : current.benefits,
    eligibilityInfo:
      typeof body?.eligibilityInfo === "string" ? body.eligibilityInfo.trim() : current.eligibilityInfo,
    requiredDocuments: Array.isArray(body?.requiredDocuments)
      ? body.requiredDocuments
      : current.requiredDocuments,
    faqs: Array.isArray(body?.faqs) ? body.faqs : current.faqs,
    ctaLabel: typeof body?.ctaLabel === "string" ? body.ctaLabel.trim() : current.ctaLabel,
    ctaDestination:
      typeof body?.ctaDestination === "string" ? body.ctaDestination.trim() : current.ctaDestination,
    displayOrder:
      body?.displayOrder !== undefined ? Number(body.displayOrder) || current.displayOrder : current.displayOrder,
    active: typeof body?.active === "boolean" ? body.active : current.active,
    seo: body?.seo ? { ...current.seo, ...body.seo, canonicalUrl: `/services/${nextSlug}` } : current.seo,
    updatedAt: todayStr,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Service",
    entityId: id,
    action: typeof body?.active === "boolean" && body.active !== current.active
      ? body.active ? "Enabled Service" : "Disabled Service"
      : "Updated Service",
    summary: `Updated "${db.services[idx].name}" (active=${db.services[idx].active}).`,
  });
  saveDb(db);
  return ok({ service: db.services[idx], services: db.services });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const target = db.services.find((s) => s.id === id);
  if (!target) {
    return fail("Service not found.", 404);
  }
  db.services = db.services.filter((s) => s.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Service",
    entityId: id,
    action: "Deleted Service",
    summary: `Deleted service "${target.name}".`,
  });
  saveDb(db);
  return ok({ deletedId: id, services: db.services });
}
