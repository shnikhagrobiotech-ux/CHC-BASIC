import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { formatDisplayDate, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

function mapTicket(t: {
  ticketId: string;
  category: string;
  subject: string;
  message: string;
  status: string;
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
    adminReply: t.adminReply || undefined,
    updatedAt: formatDisplayDate(t.updatedAt),
    createdAt: formatDisplayDate(t.createdAt),
  };
}

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const rows = await prisma.supportRequest.findMany({ orderBy: { createdAt: "desc" } });
  return ok({ tickets: rows.map(mapTicket) });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const ticketId = String(body?.ticketId ?? "");
  const current = await prisma.supportRequest.findUnique({ where: { ticketId } });
  if (!current) {
    return fail("Support ticket not found.", 404);
  }

  const nextStatus = ["Open", "In Review", "Resolved"].includes(body?.status)
    ? body.status
    : current.status;

  const updated = await prisma.supportRequest.update({
    where: { ticketId },
    data: {
      status: nextStatus,
      adminReply:
        typeof body?.adminReply === "string" ? body.adminReply : current.adminReply,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Support",
    entityId: ticketId,
    action: "Updated Ticket",
    summary: `${current.subject}: ${current.status} -> ${nextStatus}.`,
  });

  const rows = await prisma.supportRequest.findMany({ orderBy: { createdAt: "desc" } });
  return ok({ ticket: mapTicket(updated), tickets: rows.map(mapTicket) });
}
