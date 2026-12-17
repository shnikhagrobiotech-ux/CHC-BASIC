import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import { generatePrefixId, readServicesFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const guard = await requireAdminPermission([
    "services.create",
    "services.edit",
    "services.publish",
  ]);
  if (!guard.ok) return guard.response;
  const services = await readServicesFromDb(false);
  return ok({ services });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminPermission("services.create");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("services.publish");
  const wantActive = body?.active === true && canPublish;
  const name = String(body?.name ?? "").trim();
  const slug = toSlug(String(body?.slug || name));
  if (!name || !slug) {
    return fail("Service name and valid URL slug are required.", 400);
  }

  const existing = await prisma.service.findUnique({ where: { slug } });
  if (existing) {
    return fail(`A service with slug "${slug}" already exists.`, 409);
  }

  const totalCount = await prisma.service.count();
  const benefits = Array.isArray(body?.benefits)
    ? body.benefits.map((b: unknown) => String(b).trim()).filter(Boolean)
    : ["Transparent rate and fee checklist", "Human advisor callback"];
  const requiredDocuments = Array.isArray(body?.requiredDocuments)
    ? body.requiredDocuments.map((d: unknown) => String(d).trim()).filter(Boolean)
    : ["Standard KYC verification (submitted only during formal lender stage)"];
  const faqs = Array.isArray(body?.faqs) ? body.faqs : [];

  const created = await prisma.service.create({
    data: {
      id: generatePrefixId("srv"),
      name,
      category: String(body?.category || "Loans"),
      slug,
      icon: String(body?.icon || "banknote"),
      featuredImage: String(body?.featuredImage ?? "/credit-help-center-logo.jpg").trim(),
      shortDescription:
        String(body?.shortDescription ?? "").trim() ||
        `Explore ${name} terms and submit a callback enquiry.`,
      detailedDescription:
        String(body?.detailedDescription ?? "").trim() ||
        `Detailed overview and guidance for ${name}.`,
      benefitsJson: JSON.stringify(benefits),
      eligibilityInfo:
        String(body?.eligibilityInfo ?? "").trim() ||
        "Available to eligible applicants upon lender review.",
      requiredDocumentsJson: JSON.stringify(requiredDocuments),
      faqsJson: JSON.stringify(faqs),
      ctaLabel: String(body?.ctaLabel ?? `Enquire about ${name}`).trim(),
      ctaDestination: String(
        body?.ctaDestination ?? `/enquiry?service=${encodeURIComponent(name)}`
      ).trim(),
      displayOrder: Number(body?.displayOrder) || totalCount + 1,
      active: wantActive,
      metaTitle: String(body?.seo?.metaTitle ?? `${name} | Credit Help Center`).trim(),
      metaDescription: String(
        body?.seo?.metaDescription ?? body?.shortDescription ?? `Learn about ${name} at Credit Help Center.`
      ).trim(),
      canonicalUrl: `/services/${slug}`,
      ogImage: String(body?.featuredImage ?? "/credit-help-center-logo.jpg").trim(),
      noIndex: Boolean(body?.seo?.noIndex),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Service",
    entityId: created.id,
    action: "Created Service",
    summary: `Added service "${created.name}" (/services/${created.slug}, active=${created.active}).`,
  });

  const services = await readServicesFromDb(false);
  return ok({ service: services.find((s) => s.id === created.id), services });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminPermission(["services.edit", "services.publish"]);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("services.publish");
  if (typeof body?.active === "boolean" && !canPublish) {
    return fail("Forbidden: Missing services.publish permission.", 403, "FORBIDDEN_PUBLISH");
  }
  const id = String(body?.id ?? "");
  const current = await prisma.service.findUnique({ where: { id } });
  if (!current) {
    return fail("Service not found.", 404);
  }

  const nextSlug = body?.slug ? toSlug(String(body.slug)) : current.slug;
  if (nextSlug !== current.slug) {
    const conflict = await prisma.service.findUnique({ where: { slug: nextSlug } });
    if (conflict && conflict.id !== id) {
      return fail(`Slug "${nextSlug}" is already in use.`, 409);
    }
  }

  const nextActive = typeof body?.active === "boolean" ? body.active : current.active;
  const updated = await prisma.service.update({
    where: { id },
    data: {
      name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
      category: body?.category ?? current.category,
      slug: nextSlug,
      icon: body?.icon ?? current.icon,
      featuredImage:
        typeof body?.featuredImage === "string" ? body.featuredImage.trim() : current.featuredImage,
      shortDescription:
        typeof body?.shortDescription === "string"
          ? body.shortDescription.trim()
          : current.shortDescription,
      detailedDescription:
        typeof body?.detailedDescription === "string"
          ? body.detailedDescription.trim()
          : current.detailedDescription,
      benefitsJson: Array.isArray(body?.benefits)
        ? JSON.stringify(body.benefits)
        : current.benefitsJson,
      eligibilityInfo:
        typeof body?.eligibilityInfo === "string"
          ? body.eligibilityInfo.trim()
          : current.eligibilityInfo,
      requiredDocumentsJson: Array.isArray(body?.requiredDocuments)
        ? JSON.stringify(body.requiredDocuments)
        : current.requiredDocumentsJson,
      faqsJson: Array.isArray(body?.faqs) ? JSON.stringify(body.faqs) : current.faqsJson,
      ctaLabel: typeof body?.ctaLabel === "string" ? body.ctaLabel.trim() : current.ctaLabel,
      ctaDestination:
        typeof body?.ctaDestination === "string"
          ? body.ctaDestination.trim()
          : current.ctaDestination,
      displayOrder:
        body?.displayOrder !== undefined
          ? Number(body.displayOrder) || current.displayOrder
          : current.displayOrder,
      active: nextActive,
      metaTitle: body?.seo?.metaTitle ?? current.metaTitle,
      metaDescription: body?.seo?.metaDescription ?? current.metaDescription,
      canonicalUrl: `/services/${nextSlug}`,
      ogImage: body?.seo?.ogImage ?? current.ogImage,
      noIndex: typeof body?.seo?.noIndex === "boolean" ? body.seo.noIndex : current.noIndex,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Service",
    entityId: id,
    action:
      typeof body?.active === "boolean" && body.active !== current.active
        ? body.active
          ? "Enabled Service"
          : "Disabled Service"
        : "Updated Service",
    summary: `Updated "${updated.name}" (active=${updated.active}).`,
  });

  const services = await readServicesFromDb(false);
  return ok({ service: services.find((s) => s.id === id), services });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminPermission("services.publish");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.service.findUnique({ where: { id } });
  if (!target) {
    return fail("Service not found.", 404);
  }

  const refEnquiries = await prisma.enquiry.count({
    where: { interestedService: target.name },
  });
  if (refEnquiries > 0) {
    return fail(
      `Cannot delete "${target.name}" because ${refEnquiries} enquiry record(s) reference it. Unpublish it instead.`,
      409,
      "SERVICE_IN_USE"
    );
  }

  await prisma.service.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Service",
    entityId: id,
    action: "Deleted Service",
    summary: `Deleted service "${target.name}".`,
  });

  const services = await readServicesFromDb(false);
  return ok({ deletedId: id, services });
}
