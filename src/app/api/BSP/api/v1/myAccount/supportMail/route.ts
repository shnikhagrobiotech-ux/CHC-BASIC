import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { generateId, getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const body = await request.json().catch(() => null);
  const category = String(body?.category ?? "General").trim();
  const subject = String(body?.subject ?? "").trim();
  const message = String(body?.message ?? "").trim();

  if (!subject || !message) {
    return fail("Subject and message are required.", 400);
  }

  const db = getDb();
  const ticket = {
    ticketId: `TKT-${Math.floor(10000 + Math.random() * 89999)}`,
    category,
    subject,
    message,
    status: "Open" as const,
    createdAt: "16 Dec 2026",
  };
  db.tickets.unshift(ticket);
  saveDb(db);

  return ok({
    ticket,
    requestId: generateId("sup"),
  });
}
