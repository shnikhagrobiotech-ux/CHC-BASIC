import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ tickets: db.tickets });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const ticketId = String(body?.ticketId ?? "");
  const db = getDb();
  const idx = db.tickets.findIndex((t) => t.ticketId === ticketId);
  if (idx === -1) {
    return fail("Support ticket not found.", 404);
  }

  const current = db.tickets[idx];
  const nextStatus = body?.status ?? current.status;
  db.tickets[idx] = {
    ...current,
    status: nextStatus,
    adminReply:
      typeof body?.adminReply === "string" ? body.adminReply : current.adminReply,
    updatedAt: "16 Dec 2026",
  };
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "Support",
    entityId: ticketId,
    action: "Updated Ticket",
    summary: `${current.subject}: ${current.status} -> ${nextStatus}.`,
  });
  saveDb(db);

  return ok({ ticket: db.tickets[idx], tickets: db.tickets });
}
