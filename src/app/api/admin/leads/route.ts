import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";
import type { CustomerLead } from "@/lib/types";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ leads: db.customerLeads });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const customerName = String(body?.customerName ?? "").trim();
  const mobileNo = String(body?.mobileNo ?? "").replace(/\D/g, "");
  if (!customerName || mobileNo.length !== 10) {
    return fail("Valid customer name and 10-digit mobile number are required.", 400);
  }

  const db = getDb();
  const newLead: CustomerLead = {
    id: `CL-${Math.floor(400 + Math.random() * 599)}`,
    customerName,
    mobileNo,
    city: String(body?.city ?? "Gurugram").trim() || "Gurugram",
    productInterest: String(body?.productInterest ?? "Personal Loan").trim() || "Personal Loan",
    cibilScore: Number(body?.cibilScore) || 750,
    monthlyIncome: Number(body?.monthlyIncome) || 75000,
    source: body?.source || "Web Organic",
    assignedTo: String(body?.assignedTo ?? "Neha Kapoor").trim() || "Neha Kapoor",
    stage: body?.stage || "New",
    notes: String(body?.notes ?? "").trim(),
    createdAt: "16 Dec 2026",
  };

  db.customerLeads.unshift(newLead);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "Lead",
    entityId: newLead.id,
    action: "Created Lead",
    summary: `Added lead ${newLead.customerName} (${newLead.productInterest}).`,
  });
  saveDb(db);
  return ok({ lead: newLead, leads: db.customerLeads });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.customerLeads.findIndex((l) => l.id === id);
  if (idx === -1) {
    return fail("Lead not found.", 404);
  }

  const current = db.customerLeads[idx];
  const actor = guard.session.displayName ?? "CreditOps Admin";
  if (body?.action === "convert") {
    current.stage = "Converted";
    const chosenOffer = body?.offerId
      ? db.offers.find((o) => o.offerId === String(body.offerId))
      : undefined;
    const productLabel = chosenOffer?.bannerTitle ?? current.productInterest;
    const lenderLabel = chosenOffer?.lenderName ?? "Demo Partner Bank C";
    const limitLabel =
      typeof body?.amountOrLimit === "string" && body.amountOrLimit.trim()
        ? body.amountOrLimit.trim()
        : chosenOffer?.maxLimitOrAmount ?? "₹5,00,000";

    const newApp = {
      leadId: `LEAD-${Math.floor(100000 + Math.random() * 899999)}`,
      referenceNo: `CHCAPP-${Math.floor(10000 + Math.random() * 89999)}`,
      offerId: chosenOffer?.offerId ?? "off_hdfc_pl",
      productType: chosenOffer?.subProductType ?? current.productInterest,
      bannerTitle: `${productLabel} (${current.customerName})`,
      lenderName: lenderLabel,
      amountOrLimit: limitLabel,
      status: "Under Review" as const,
      reviewerNote:
        typeof body?.reviewerNote === "string" && body.reviewerNote.trim()
          ? body.reviewerNote.trim()
          : `Converted from lead ${current.id} by Admin.`,
      updatedAt: "16 Dec 2026",
      createdAt: "16 Dec 2026",
    };
    db.leads.unshift(newApp);
    appendAuditLog(db, {
      actor,
      entityType: "Lead",
      entityId: current.id,
      action: "Converted to Application",
      summary: `Converted ${current.customerName} to ${newApp.referenceNo} (${lenderLabel}, ${limitLabel}).`,
    });
    saveDb(db);
    return ok({ lead: current, convertedApplication: newApp, leads: db.customerLeads });
  }

  db.customerLeads[idx] = {
    ...current,
    stage: body?.stage ?? current.stage,
    assignedTo: typeof body?.assignedTo === "string" ? body.assignedTo : current.assignedTo,
    notes: typeof body?.notes === "string" ? body.notes : current.notes,
    productInterest:
      typeof body?.productInterest === "string" ? body.productInterest : current.productInterest,
    cibilScore:
      typeof body?.cibilScore === "number" || typeof body?.cibilScore === "string"
        ? Number(body.cibilScore) || current.cibilScore
        : current.cibilScore,
    monthlyIncome:
      typeof body?.monthlyIncome === "number" || typeof body?.monthlyIncome === "string"
        ? Number(body.monthlyIncome) || current.monthlyIncome
        : current.monthlyIncome,
  };
  appendAuditLog(db, {
    actor,
    entityType: "Lead",
    entityId: current.id,
    action: "Updated Lead",
    summary: `${current.customerName}: stage ${current.stage} -> ${db.customerLeads[idx].stage}, advisor ${db.customerLeads[idx].assignedTo}.`,
  });
  saveDb(db);
  return ok({ lead: db.customerLeads[idx], leads: db.customerLeads });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const next = db.customerLeads.filter((l) => l.id !== id);
  if (next.length === db.customerLeads.length) {
    return fail("Lead not found.", 404);
  }
  db.customerLeads = next;
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "Lead",
    entityId: id,
    action: "Deleted Lead",
    summary: `Removed lead ${id}.`,
  });
  saveDb(db);
  return ok({ deletedId: id, leads: db.customerLeads });
}
