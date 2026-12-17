import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { formatDisplayDate, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { buildSupportWhereScope } from "@/lib/rbac";

function mapTicket(t: {
  ticketId: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  assignedStaffId: string | null;
  assignedStaffName: string;
  adminReply: string;
  updatedAt: Date;
  createdAt: Date;
}) {
  return {
    ticketId: t.ticketId,
    category: t.category,
    subject: t.subject,
    message: t.message,
    status: t.status as "Open" | "In Review" | "Resolved",
    assignedStaffId: t.assignedStaffId ?? "",
    assignedStaffName: t.assignedStaffName,
    adminReply: t.adminReply || undefined,
    updatedAt: formatDisplayDate(t.updatedAt),
    createdAt: formatDisplayDate(t.createdAt),
  };
}

export async function GET() {
  const guard = await requireAdminPermission("support.view");
  if (!guard.ok) return guard.response;

  if (!guard.session.isSuperAdmin && guard.session.supportScope === "NONE") {
    return fail("Forbidden: Your role does not include support ticket scope.", 403, "FORBIDDEN_SCOPE");
  }

  const rows = await prisma.supportRequest.findMany({
    where: buildSupportWhereScope(guard.session.adminUserId, guard.session.supportScope),
    orderBy: { createdAt: "desc" },
  });
  return ok({ tickets: rows.map(mapTicket) });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission([
    "support.reply",
    "support.assign",
    "support.close",
  ]);
  if (!guard.ok) return guard.response;

  const s = guard.session;
  const has = (p: string) => s.isSuperAdmin || s.permissions.includes(p);

  const body = await request.json().catch(() => null);
  const ticketId = String(body?.ticketId ?? "");
  const scopeWhere = buildSupportWhereScope(s.adminUserId, s.supportScope);
  const current = await prisma.supportRequest.findFirst({ where: { ticketId, ...scopeWhere } });
  if (!current) {
    return fail("Support ticket not found or outside your assigned scope.", 403, "FORBIDDEN_RECORD_SCOPE");
  }

  if (typeof body?.adminReply === "string" && body.adminReply !== current.adminReply && !has("support.reply")) {
    return fail("Forbidden: Missing support.reply permission.", 403, "FORBIDDEN_PERMISSION");
  }
  if (body?.status === "Resolved" && !has("support.close")) {
    return fail("Forbidden: Missing support.close permission.", 403, "FORBIDDEN_PERMISSION");
  }

  let nextAssignedStaffId = current.assignedStaffId;
  let nextAssignedStaffName = current.assignedStaffName;
  if (typeof body?.assignedStaffId === "string") {
    if (!has("support.assign")) {
      return fail("Forbidden: Missing support.assign permission.", 403, "FORBIDDEN_PERMISSION");
    }
    const targetId = body.assignedStaffId.trim();
    if (!targetId) {
      nextAssignedStaffId = null;
      nextAssignedStaffName = "Unassigned";
    } else {
      const target = await prisma.adminUser.findUnique({
        where: { id: targetId },
        select: { id: true, name: true },
      });
      if (!target) return fail("Assigned staff member not found.", 404);
      nextAssignedStaffId = target.id;
      nextAssignedStaffName = target.name;
    }
  }

  const nextStatus = ["Open", "In Review", "Resolved"].includes(body?.status)
    ? body.status
    : current.status;

  const updated = await prisma.supportRequest.update({
    where: { ticketId },
    data: {
      status: nextStatus,
      assignedStaffId: nextAssignedStaffId,
      assignedStaffName: nextAssignedStaffName,
      adminReply:
        typeof body?.adminReply === "string" ? body.adminReply : current.adminReply,
    },
  });

  await writeAuditLog({
    actor: s.displayName,
    adminUserId: s.adminUserId,
    entityType: "Support",
    entityId: ticketId,
    action: "Updated Ticket",
    summary: `${current.subject}: ${current.status} -> ${nextStatus}.`,
  });

  const rows = await prisma.supportRequest.findMany({
    where: scopeWhere,
    orderBy: { createdAt: "desc" },
  });
  return ok({ ticket: mapTicket(updated), tickets: rows.map(mapTicket) });
}
