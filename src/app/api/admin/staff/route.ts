import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies, revokeAllAdminSessions } from "@/lib/auth";
import { ensureDatabaseReady, formatDisplayDate, formatDisplayDateTime, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { hashPasswordScrypt } from "@/lib/seed-v1";

function toPublicStaff(s: {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  mfaEnabled: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role as "SUPER_ADMIN" | "STAFF",
    active: s.active,
    mfaEnabled: s.mfaEnabled,
    lastLoginAt: s.lastLoginAt ? formatDisplayDateTime(s.lastLoginAt) : "Never",
    createdAt: formatDisplayDate(s.createdAt),
  };
}

export async function GET() {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  await ensureDatabaseReady();
  const rows = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return ok({ staffUsers: rows.map(toPublicStaff) });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const role = body?.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "STAFF";

  if (!name || !email.includes("@") || password.length < 10) {
    return fail(
      "Name, valid email, and password (minimum 10 characters) are required.",
      400,
      "INVALID_STAFF_INPUT"
    );
  }

  await ensureDatabaseReady();
  const exists = await prisma.adminUser.findUnique({ where: { email } });
  if (exists) {
    return fail("A staff user with this email already exists.", 409, "DUPLICATE_EMAIL");
  }

  const created = await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash: hashPasswordScrypt(password),
      role,
      active: true,
      mfaEnabled: false,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: created.id,
    action: "Created Staff Account",
    summary: `Created ${created.role} user ${created.name} (${created.email}).`,
  });

  const rows = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return ok({ staff: toPublicStaff(created), staffUsers: rows.map(toPublicStaff) });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  await ensureDatabaseReady();
  const current = await prisma.adminUser.findUnique({ where: { id } });
  if (!current) {
    return fail("Staff user not found.", 404);
  }

  const nextRole =
    body?.role === "SUPER_ADMIN" || body?.role === "STAFF" ? body.role : current.role;
  const nextActive = typeof body?.active === "boolean" ? body.active : current.active;

  if (current.role === "SUPER_ADMIN" && (nextRole !== "SUPER_ADMIN" || !nextActive)) {
    const otherActiveSupers = await prisma.adminUser.count({
      where: {
        id: { not: id },
        role: "SUPER_ADMIN",
        active: true,
      },
    });
    if (otherActiveSupers === 0) {
      return fail("At least one active Super Admin account must remain enabled.", 400);
    }
  }

  const nextPassword = typeof body?.password === "string" ? body.password : "";
  if (nextPassword && nextPassword.length < 10) {
    return fail("New password must be at least 10 characters.", 400);
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: {
      name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
      role: nextRole,
      active: nextActive,
      ...(nextPassword ? { passwordHash: hashPasswordScrypt(nextPassword) } : {}),
    },
  });

  if (!nextActive || nextPassword) {
    await revokeAllAdminSessions(id);
  }

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: id,
    action: "Updated Staff Account",
    summary: `Updated ${updated.name} (role=${nextRole}, active=${nextActive}).`,
  });

  const rows = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return ok({ staff: toPublicStaff(updated), staffUsers: rows.map(toPublicStaff) });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (id === guard.session.adminUserId) {
    return fail("You cannot delete your own active session account.", 400);
  }

  await ensureDatabaseReady();
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) {
    return fail("Staff user not found.", 404);
  }

  if (target.role === "SUPER_ADMIN") {
    const activeSupers = await prisma.adminUser.count({
      where: { id: { not: id }, role: "SUPER_ADMIN", active: true },
    });
    if (activeSupers === 0) {
      return fail("Cannot remove the sole active Super Admin account.", 400);
    }
  }

  await prisma.adminUser.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: id,
    action: "Deleted Staff Account",
    summary: `Removed staff user ${target.email}.`,
  });

  const rows = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return ok({ deletedId: id, staffUsers: rows.map(toPublicStaff) });
}
