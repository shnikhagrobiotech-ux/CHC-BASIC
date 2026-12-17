import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";
import type { LeadApplication } from "@/lib/types";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ applications: db.leads });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const bannerTitle = String(body?.bannerTitle ?? "").trim();
  const lenderName = String(body?.lenderName ?? "").trim();
  if (!bannerTitle || !lenderName) {
    return fail("Product title and lender name are required.", 400);
  }

  const db = getDb();
  const app: LeadApplication = {
    leadId: `LEAD-${Math.floor(100000 + Math.random() * 899999)}`,
    referenceNo: `PBAPP-${Math.floor(10000 + Math.random() * 89999)}`,
    offerId: String(body?.offerId ?? "manual_offer"),
    productType: String(body?.productType ?? "Credit Card"),
    bannerTitle,
    lenderName,
    amountOrLimit: String(body?.amountOrLimit ?? "₹3,00,000"),
    status: body?.status || "Submitted",
    reviewerNote: String(body?.reviewerNote ?? "Created via Admin Console."),
    updatedAt: "16 Dec 2026",
    createdAt: "16 Dec 2026",
  };

  db.leads.unshift(app);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "Application",
    entityId: app.referenceNo,
    action: "Created Application",
    summary: `Created ${app.bannerTitle} (${app.lenderName}, ${app.amountOrLimit}).`,
  });
  saveDb(db);
  return ok({ application: app, applications: db.leads });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const leadId = String(body?.leadId ?? "");
  const db = getDb();
  const idx = db.leads.findIndex((a) => a.leadId === leadId);
  if (idx === -1) {
    return fail("Application not found.", 404);
  }

  const current = db.leads[idx];
  db.leads[idx] = {
    ...current,
    status: body?.status ?? current.status,
    amountOrLimit:
      typeof body?.amountOrLimit === "string" && body.amountOrLimit.trim()
        ? body.amountOrLimit.trim()
        : current.amountOrLimit,
    reviewerNote:
      typeof body?.reviewerNote === "string" ? body.reviewerNote : current.reviewerNote,
    updatedAt: "16 Dec 2026",
  };
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "Application",
    entityId: current.referenceNo,
    action: "Updated Application",
    summary: `${current.bannerTitle}: ${current.status} -> ${db.leads[idx].status} (${db.leads[idx].amountOrLimit}).`,
  });
  saveDb(db);
  return ok({ application: db.leads[idx], applications: db.leads });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const leadId = request.nextUrl.searchParams.get("leadId") ?? "";
  const db = getDb();
  const next = db.leads.filter((a) => a.leadId !== leadId);
  if (next.length === db.leads.length) {
    return fail("Application not found.", 404);
  }
  db.leads = next;
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "Application",
    entityId: leadId,
    action: "Deleted Application",
    summary: `Removed application ${leadId}.`,
  });
  saveDb(db);
  return ok({ deletedId: leadId, applications: db.leads });
}
