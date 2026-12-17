import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";
import type { EnquiryRecord, EnquiryStatus } from "@/lib/types";

const VALID_STATUSES: EnquiryStatus[] = [
  "New",
  "Contacted",
  "Interested",
  "Follow-up",
  "Converted",
  "Closed",
];

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ enquiries: db.enquiries });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const fullName = String(body?.fullName ?? "").trim();
  const mobileNo = String(body?.mobileNo ?? "").replace(/\D/g, "");
  const email = String(body?.email ?? "").trim();
  if (fullName.length < 2 || mobileNo.length !== 10 || !email.includes("@")) {
    return fail("Valid full name, 10-digit mobile, and email are required.", 400);
  }

  const db = getDb();
  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const entry: EnquiryRecord = {
    id: `ENQ-${Math.floor(600 + Math.random() * 399)}`,
    referenceNo: `CHCENQ-${Math.floor(1000 + Math.random() * 8999)}`,
    fullName,
    mobileNo,
    email,
    city: String(body?.city ?? "Gurugram").trim() || "Gurugram",
    interestedService: String(body?.interestedService ?? "Personal Loan").trim(),
    message: String(body?.message ?? "").trim(),
    consent: true,
    source: String(body?.source ?? "Admin Entry").trim(),
    status: VALID_STATUSES.includes(body?.status) ? body.status : "New",
    followUpDate: String(body?.followUpDate ?? "").trim(),
    internalNotes: String(body?.internalNotes ?? "").trim(),
    assignedStaff: String(body?.assignedStaff ?? guard.session.displayName ?? "Admin").trim(),
    createdAt: todayStr,
    updatedAt: todayStr,
  };

  db.enquiries.unshift(entry);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Enquiry",
    entityId: entry.referenceNo,
    action: "Created Enquiry",
    summary: `Added enquiry for ${entry.fullName} (${entry.interestedService}).`,
  });
  saveDb(db);
  return ok({ enquiry: entry, enquiries: db.enquiries });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.enquiries.findIndex((e) => e.id === id);
  if (idx === -1) {
    return fail("Enquiry not found.", 404);
  }

  const current = db.enquiries[idx];
  const nextStatus: EnquiryStatus = VALID_STATUSES.includes(body?.status)
    ? body.status
    : current.status;
  const nowStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  db.enquiries[idx] = {
    ...current,
    status: nextStatus,
    followUpDate:
      typeof body?.followUpDate === "string" ? body.followUpDate : current.followUpDate,
    internalNotes:
      typeof body?.internalNotes === "string" ? body.internalNotes : current.internalNotes,
    assignedStaff:
      typeof body?.assignedStaff === "string" ? body.assignedStaff : current.assignedStaff,
    updatedAt: nowStr,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Enquiry",
    entityId: current.referenceNo,
    action: "Updated Enquiry",
    summary: `${current.fullName}: status ${current.status} -> ${nextStatus}.`,
  });
  saveDb(db);
  return ok({ enquiry: db.enquiries[idx], enquiries: db.enquiries });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const target = db.enquiries.find((e) => e.id === id);
  if (!target) {
    return fail("Enquiry not found.", 404);
  }
  db.enquiries = db.enquiries.filter((e) => e.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Enquiry",
    entityId: target.referenceNo,
    action: "Deleted Enquiry",
    summary: `Removed enquiry ${target.referenceNo} (${target.fullName}).`,
  });
  saveDb(db);
  return ok({ deletedId: id, enquiries: db.enquiries });
}
