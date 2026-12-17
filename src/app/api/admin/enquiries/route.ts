import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { readEnquiriesFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { escapeCsvCell } from "@/lib/sanitize";
import type { EnquiryStatus } from "@/lib/types";

const VALID_STATUSES: EnquiryStatus[] = [
  "New",
  "Contacted",
  "Interested",
  "Follow-up",
  "Converted",
  "Closed",
];

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format");
  const isExport = format === "csv";
  const guard = await requireAdminFromCookies(isExport ? "SUPER_ADMIN" : undefined);
  if (!guard.ok) return guard.response;

  const enquiries = await readEnquiriesFromDb();

  if (isExport) {
    const header = [
      "Reference",
      "Full Name",
      "Mobile",
      "Email",
      "City",
      "Service",
      "Status",
      "Source",
      "Assigned Staff",
      "Follow-up Date",
      "Created At",
    ].join(",");
    const lines = enquiries.map((e) =>
      [
        escapeCsvCell(e.referenceNo),
        escapeCsvCell(e.fullName),
        escapeCsvCell(e.mobileNo),
        escapeCsvCell(e.email),
        escapeCsvCell(e.city),
        escapeCsvCell(e.interestedService),
        escapeCsvCell(e.status),
        escapeCsvCell(e.source),
        escapeCsvCell(e.assignedStaff),
        escapeCsvCell(e.followUpDate),
        escapeCsvCell(e.createdAt),
      ].join(",")
    );
    await writeAuditLog({
      actor: guard.session.displayName,
      adminUserId: guard.session.adminUserId,
      entityType: "Enquiry",
      entityId: "csv-export",
      action: "Exported Enquiries CSV",
      summary: `Exported ${enquiries.length} enquiry records.`,
    });
    return new NextResponse([header, ...lines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="chc-enquiries.csv"',
      },
    });
  }

  return ok({ enquiries });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const fullName = String(body?.fullName ?? "").trim();
  const mobileNo = String(body?.mobileNo ?? "").replace(/\D/g, "");
  const email = String(body?.email ?? "").trim();
  if (fullName.length < 2 || mobileNo.length !== 10) {
    return fail("Valid full name and 10-digit mobile number are required.", 400);
  }
  if (email && !email.includes("@")) {
    return fail("Please enter a valid email address.", 400);
  }

  const referenceNo = `CHCENQ-${crypto.randomInt(10000, 99999)}`;
  const status: EnquiryStatus = VALID_STATUSES.includes(body?.status) ? body.status : "New";

  const created = await prisma.enquiry.create({
    data: {
      referenceNo,
      fullName,
      mobileNo,
      email,
      city: String(body?.city ?? "Gurugram").trim() || "Gurugram",
      interestedService: String(body?.interestedService ?? "Personal Loan").trim(),
      message: String(body?.message ?? "").trim().slice(0, 600),
      consent: true,
      sourcePage: String(body?.source ?? "Admin Entry").trim().slice(0, 80),
      status,
      followUpDate: String(body?.followUpDate ?? "").trim(),
      internalNotes: String(body?.internalNotes ?? "").trim(),
      assignedStaff: String(body?.assignedStaff ?? guard.session.displayName).trim(),
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Enquiry",
    entityId: created.referenceNo,
    action: "Created Enquiry",
    summary: `Added enquiry for ${created.fullName} (${created.interestedService}).`,
  });

  const enquiries = await readEnquiriesFromDb();
  const mapped = enquiries.find((e) => e.id === created.id);
  return ok({ enquiry: mapped, enquiries });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const current = await prisma.enquiry.findUnique({ where: { id } });
  if (!current) {
    return fail("Enquiry not found.", 404);
  }

  const nextStatus: EnquiryStatus = VALID_STATUSES.includes(body?.status)
    ? body.status
    : (current.status as EnquiryStatus);

  await prisma.enquiry.update({
    where: { id },
    data: {
      status: nextStatus,
      followUpDate:
        typeof body?.followUpDate === "string" ? body.followUpDate : current.followUpDate,
      internalNotes:
        typeof body?.internalNotes === "string" ? body.internalNotes : current.internalNotes,
      assignedStaff:
        typeof body?.assignedStaff === "string" ? body.assignedStaff : current.assignedStaff,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Enquiry",
    entityId: current.referenceNo,
    action: "Updated Enquiry",
    summary: `${current.fullName}: status ${current.status} -> ${nextStatus}.`,
  });

  const enquiries = await readEnquiriesFromDb();
  const mapped = enquiries.find((e) => e.id === id);
  return ok({ enquiry: mapped, enquiries });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.enquiry.findUnique({ where: { id } });
  if (!target) {
    return fail("Enquiry not found.", 404);
  }

  await prisma.enquiry.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Enquiry",
    entityId: target.referenceNo,
    action: "Deleted Enquiry",
    summary: `Removed enquiry ${target.referenceNo} (${target.fullName}).`,
  });

  const enquiries = await readEnquiriesFromDb();
  return ok({ deletedId: id, enquiries });
}
