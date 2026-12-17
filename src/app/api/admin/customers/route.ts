import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ customers: db.customers });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.customers.findIndex((c) => c.id === id);
  if (idx === -1) {
    return fail("Customer not found.", 404);
  }

  const current = db.customers[idx];
  db.customers[idx] = {
    ...current,
    status: body?.status === "Inactive" ? "Inactive" : body?.status === "Active" ? "Active" : current.status,
    city: typeof body?.city === "string" && body.city.trim() ? body.city.trim() : current.city,
  };
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Customer",
    entityId: current.id,
    action: "Updated Customer",
    summary: `${current.fullName}: status ${db.customers[idx].status}, city ${db.customers[idx].city}.`,
  });
  saveDb(db);
  return ok({ customer: db.customers[idx], customers: db.customers });
}
