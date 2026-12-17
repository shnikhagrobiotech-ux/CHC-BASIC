import { randomInt } from "node:crypto";
import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { hashPasswordScrypt } from "@/lib/seed-v1";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { StaffUser } from "@/lib/types";

function toPublicStaff(s: StaffUser) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    active: s.active,
    mfaEnabled: s.mfaEnabled,
    lastLoginAt: s.lastLoginAt,
    createdAt: s.createdAt,
  };
}

export async function GET() {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ staffUsers: db.staffUsers.map(toPublicStaff) });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const role = body?.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "STAFF";

  if (!name || !email.includes("@") || password.length < 8) {
    return fail("Name, valid email, and password (min 8 chars) are required.", 400);
  }

  const db = getDb();
  if (db.staffUsers.some((s) => s.email.toLowerCase() === email)) {
    return fail("A staff user with this email already exists.", 409);
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const mfaEnabled = Boolean(body?.mfaEnabled);
  const providedMfa = typeof body?.mfaCode === "string" ? body.mfaCode.trim() : "";
  const mfaCode = mfaEnabled
    ? /^\d{6}$/.test(providedMfa)
      ? providedMfa
      : String(randomInt(100000, 1000000))
    : undefined;

  const user: StaffUser = {
    id: generateId("stf"),
    name,
    email,
    passwordHash: hashPasswordScrypt(password),
    role,
    active: true,
    mfaEnabled,
    ...(mfaCode ? { mfaCode } : {}),
    lastLoginAt: "Never",
    createdAt: todayStr,
  };

  db.staffUsers.push(user);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Super Admin",
    entityType: "Staff",
    entityId: user.id,
    action: "Created Staff Account",
    summary: `Created ${user.role} user ${user.name} (${user.email}).`,
  });
  saveDb(db);
  return ok({
    staff: toPublicStaff(user),
    staffUsers: db.staffUsers.map(toPublicStaff),
    ...(mfaCode && !providedMfa ? { generatedMfaCode: mfaCode } : {}),
  });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.staffUsers.findIndex((s) => s.id === id);
  if (idx === -1) {
    return fail("Staff user not found.", 404);
  }

  const current = db.staffUsers[idx];
  const nextRole =
    body?.role === "SUPER_ADMIN" || body?.role === "STAFF" ? body.role : current.role;
  const nextActive = typeof body?.active === "boolean" ? body.active : current.active;

  // Prevent locking out the last active Super Admin
  const otherActiveSupers = db.staffUsers.filter(
    (s) => s.id !== id && s.role === "SUPER_ADMIN" && s.active
  );
  if (current.role === "SUPER_ADMIN" && (nextRole !== "SUPER_ADMIN" || !nextActive) && otherActiveSupers.length === 0) {
    return fail("At least one active Super Admin account must remain enabled.", 400);
  }

  db.staffUsers[idx] = {
    ...current,
    name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
    role: nextRole,
    active: nextActive,
    mfaEnabled: typeof body?.mfaEnabled === "boolean" ? body.mfaEnabled : current.mfaEnabled,
    passwordHash:
      typeof body?.password === "string" && body.password.length >= 8
        ? hashPasswordScrypt(body.password)
        : current.passwordHash,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Super Admin",
    entityType: "Staff",
    entityId: id,
    action: "Updated Staff Account",
    summary: `Updated ${db.staffUsers[idx].name} (role=${nextRole}, active=${nextActive}, mfa=${db.staffUsers[idx].mfaEnabled}).`,
  });
  saveDb(db);
  return ok({
    staff: toPublicStaff(db.staffUsers[idx]),
    staffUsers: db.staffUsers.map(toPublicStaff),
  });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (id === (guard.session.staffId ?? guard.session.customerId)) {
    return fail("You cannot delete your own active session account.", 400);
  }

  const db = getDb();
  const target = db.staffUsers.find((s) => s.id === id);
  if (!target) {
    return fail("Staff user not found.", 404);
  }
  if (target.role === "SUPER_ADMIN" && db.staffUsers.filter((s) => s.role === "SUPER_ADMIN" && s.active).length <= 1) {
    return fail("Cannot remove the sole active Super Admin account.", 400);
  }

  db.staffUsers = db.staffUsers.filter((s) => s.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Super Admin",
    entityType: "Staff",
    entityId: id,
    action: "Deleted Staff Account",
    summary: `Removed staff user ${target.email}.`,
  });
  saveDb(db);
  return ok({ deletedId: id, staffUsers: db.staffUsers.map(toPublicStaff) });
}
