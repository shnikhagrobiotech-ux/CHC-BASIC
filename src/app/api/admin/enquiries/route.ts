import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { formatDisplayDate, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { buildEnquiryWhereScope } from "@/lib/rbac";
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

function mapEnquiry(e: {
  id: string;
  referenceNo: string;
  fullName: string;
  mobileNo: string;
  email: string;
  city: string;
  panNumber: string;
  aadhaarNumber: string;
  interestedService: string;
  message: string;
  consent: boolean;
  sourcePage: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  status: string;
  followUpDate: string;
  internalNotes: string;
  assignedStaffId: string | null;
  assignedStaff: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: e.id,
    referenceNo: e.referenceNo,
    fullName: e.fullName,
    mobileNo: e.mobileNo,
    email: e.email,
    city: e.city,
    panNumber: e.panNumber,
    aadhaarNumber: e.aadhaarNumber,
    interestedService: e.interestedService,
    message: e.message,
    consent: e.consent,
    source: e.sourcePage,
    referrer: e.referrer,
    utmSource: e.utmSource,
    utmMedium: e.utmMedium,
    utmCampaign: e.utmCampaign,
    status: e.status as EnquiryStatus,
    followUpDate: e.followUpDate,
    internalNotes: e.internalNotes,
    assignedStaffId: e.assignedStaffId ?? "",
    assignedStaff: e.assignedStaff,
    createdAt: formatDisplayDate(e.createdAt),
    createdAtIso: e.createdAt.toISOString(),
    updatedAt: formatDisplayDate(e.updatedAt),
  };
}

async function listScopedEnquiries(adminUserId: string, scope: "ALL" | "TEAM" | "ASSIGNED" | "NONE") {
  const rows = await prisma.enquiry.findMany({
    where: buildEnquiryWhereScope(adminUserId, scope),
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapEnquiry);
}

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format");
  const isExport = format === "csv";
  const guard = await requireAdminPermission(isExport ? "enquiries.export" : "enquiries.view");
  if (!guard.ok) return guard.response;

  if (!guard.session.isSuperAdmin && guard.session.enquiryScope === "NONE") {
    return fail("Forbidden: Your role does not include enquiry data scope.", 403, "FORBIDDEN_SCOPE");
  }

  const enquiries = await listScopedEnquiries(
    guard.session.adminUserId,
    guard.session.enquiryScope
  );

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
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("enquiries.create");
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

  const canAssign =
    guard.session.isSuperAdmin || guard.session.permissions.includes("enquiries.assign");
  let assignedStaffId: string | null = guard.session.adminUserId;
  let assignedStaff = guard.session.displayName;

  if (canAssign && typeof body?.assignedStaffId === "string" && body.assignedStaffId.trim()) {
    const targetAdmin = await prisma.adminUser.findUnique({
      where: { id: body.assignedStaffId.trim() },
      select: { id: true, name: true },
    });
    if (targetAdmin) {
      assignedStaffId = targetAdmin.id;
      assignedStaff = targetAdmin.name;
    }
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
      assignedStaffId,
      assignedStaff,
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

  const enquiries = await listScopedEnquiries(
    guard.session.adminUserId,
    guard.session.enquiryScope
  );
  return ok({ enquiry: enquiries.find((e) => e.id === created.id), enquiries });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("enquiries.edit");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const scopeWhere = buildEnquiryWhereScope(guard.session.adminUserId, guard.session.enquiryScope);
  const current = await prisma.enquiry.findFirst({ where: { id, ...scopeWhere } });
  if (!current) {
    return fail("Enquiry not found or outside your assigned scope.", 403, "FORBIDDEN_RECORD_SCOPE");
  }

  let nextAssignedStaffId = current.assignedStaffId;
  let nextAssignedStaff = current.assignedStaff;

  const wantsAssign =
    typeof body?.assignedStaffId === "string" || typeof body?.assignedStaff === "string";
  if (wantsAssign) {
    const canAssign =
      guard.session.isSuperAdmin || guard.session.permissions.includes("enquiries.assign");
    if (!canAssign) {
      return fail("Forbidden: Missing enquiries.assign permission.", 403, "FORBIDDEN_PERMISSION");
    }
    if (typeof body?.assignedStaffId === "string") {
      const targetId = body.assignedStaffId.trim();
      if (!targetId) {
        nextAssignedStaffId = null;
        nextAssignedStaff = "Unassigned";
      } else {
        const staffRow = await prisma.adminUser.findUnique({
          where: { id: targetId },
          select: { id: true, name: true },
        });
        if (!staffRow) return fail("Assigned staff member not found.", 404);
        nextAssignedStaffId = staffRow.id;
        nextAssignedStaff = staffRow.name;
      }
    } else if (typeof body?.assignedStaff === "string") {
      nextAssignedStaff = body.assignedStaff.trim() || "Unassigned";
    }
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
      assignedStaffId: nextAssignedStaffId,
      assignedStaff: nextAssignedStaff,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Enquiry",
    entityId: current.referenceNo,
    action: wantsAssign ? "Assigned / Updated Enquiry" : "Updated Enquiry",
    summary: `${current.fullName}: status ${current.status} -> ${nextStatus}, staff=${nextAssignedStaff}.`,
  });

  const enquiries = await listScopedEnquiries(
    guard.session.adminUserId,
    guard.session.enquiryScope
  );
  return ok({ enquiry: enquiries.find((e) => e.id === id), enquiries });
}

export async function DELETE(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("enquiries.delete");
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

  const enquiries = await listScopedEnquiries(
    guard.session.adminUserId,
    guard.session.enquiryScope
  );
  return ok({ deletedId: id, enquiries });
}
