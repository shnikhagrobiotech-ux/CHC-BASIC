import { NextRequest } from "next/server";
import { checkRateLimit, fail, ok } from "@/lib/auth";
import { hashPasswordScrypt } from "@/lib/seed-v1";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { StaffUser } from "@/lib/types";

export async function GET() {
  const db = getDb();
  return ok({ needsSetup: db.staffUsers.length === 0 });
}

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`admin-setup:${clientIp}`, 10, 60_000)) {
    return fail("Too many setup attempts. Wait before retrying.", 429, "RATE_LIMITED");
  }

  const db = getDb();
  if (db.staffUsers.length > 0) {
    return fail("Initial Super Admin is already configured.", 403, "SETUP_ALREADY_COMPLETED");
  }

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (name.length < 2 || !email.includes("@") || password.length < 8) {
    return fail(
      "Full name, valid email, and password (minimum 8 characters) are required.",
      400,
      "INVALID_SETUP_INPUT"
    );
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const admin: StaffUser = {
    id: generateId("stf"),
    name,
    email,
    passwordHash: hashPasswordScrypt(password),
    role: "SUPER_ADMIN",
    active: true,
    mfaEnabled: false,
    lastLoginAt: "Never",
    createdAt: todayStr,
  };

  db.staffUsers.push(admin);
  appendAuditLog(db, {
    actor: admin.name,
    entityType: "Staff",
    entityId: admin.id,
    action: "Initial Super Admin Setup",
    summary: `Initialized Super Admin account (${admin.email}).`,
  });
  saveDb(db);

  return ok({ configured: true, email: admin.email, role: admin.role });
}
