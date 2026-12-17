import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { ensureDatabaseReady, formatDisplayDate, generatePrefixId, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

function mapFaq(f: {
  id: string;
  category: string;
  serviceSlug: string;
  question: string;
  answer: string;
  displayOrder: number;
  active: boolean;
  updatedAt: Date;
}) {
  return {
    ...f,
    updatedAt: formatDisplayDate(f.updatedAt),
  };
}

export async function GET() {
  const guard = await requireAdminPermission(["faqs.edit", "faqs.publish"]);
  if (!guard.ok) return guard.response;
  await ensureDatabaseReady();
  const rows = await prisma.fAQ.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ faqs: rows.map(mapFaq) });
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("faqs.edit");
  if (!guard.ok) return guard.response;

  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("faqs.publish");
  const body = await request.json().catch(() => null);
  if (body?.active === true && !canPublish) {
    return fail("Forbidden: Missing faqs.publish permission.", 403, "FORBIDDEN_PUBLISH");
  }
  const question = String(body?.question ?? "").trim();
  const answer = String(body?.answer ?? "").trim();
  if (!question || !answer) return fail("Question and answer are required.", 400);

  const count = await prisma.fAQ.count();
  const created = await prisma.fAQ.create({
    data: {
      id: generatePrefixId("faq"),
      category: String(body?.category ?? "General").trim(),
      serviceSlug: String(body?.serviceSlug ?? "").trim(),
      question,
      answer,
      displayOrder: Number(body?.displayOrder) || count + 1,
      active: canPublish ? body?.active !== false : false,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "CMS",
    entityId: created.id,
    action: "Created FAQ",
    summary: `Added FAQ "${created.question.slice(0, 60)}".`,
  });

  const rows = await prisma.fAQ.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ faq: mapFaq(created), faqs: rows.map(mapFaq) });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission(["faqs.edit", "faqs.publish"]);
  if (!guard.ok) return guard.response;

  const canPublish =
    guard.session.isSuperAdmin || guard.session.permissions.includes("faqs.publish");
  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const current = await prisma.fAQ.findUnique({ where: { id } });
  if (!current) return fail("FAQ not found.", 404);

  if (
    ((typeof body?.active === "boolean" && body.active !== current.active) || current.active) &&
    !canPublish
  ) {
    return fail(
      "Forbidden: Missing faqs.publish permission to modify or publish live FAQs.",
      403,
      "FORBIDDEN_PUBLISH"
    );
  }

  const updated = await prisma.fAQ.update({
    where: { id },
    data: {
      category: typeof body?.category === "string" ? body.category.trim() : current.category,
      serviceSlug: typeof body?.serviceSlug === "string" ? body.serviceSlug.trim() : current.serviceSlug,
      question:
        typeof body?.question === "string" && body.question.trim()
          ? body.question.trim()
          : current.question,
      answer:
        typeof body?.answer === "string" && body.answer.trim() ? body.answer.trim() : current.answer,
      displayOrder:
        body?.displayOrder !== undefined ? Number(body.displayOrder) || current.displayOrder : current.displayOrder,
      active: typeof body?.active === "boolean" ? body.active : current.active,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "CMS",
    entityId: id,
    action: "Updated FAQ",
    summary: `Updated FAQ "${updated.question.slice(0, 60)}" (active=${updated.active}).`,
  });

  const rows = await prisma.fAQ.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ faq: mapFaq(updated), faqs: rows.map(mapFaq) });
}

export async function DELETE(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("faqs.publish");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.fAQ.findUnique({ where: { id } });
  if (!target) return fail("FAQ not found.", 404);

  await prisma.fAQ.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "CMS",
    entityId: id,
    action: "Deleted FAQ",
    summary: `Deleted FAQ "${target.question.slice(0, 60)}".`,
  });

  const rows = await prisma.fAQ.findMany({ orderBy: { displayOrder: "asc" } });
  return ok({ deletedId: id, faqs: rows.map(mapFaq) });
}
