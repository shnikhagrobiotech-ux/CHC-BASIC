import { NextRequest } from "next/server";
import {
  fail,
  ok,
  requireAdminPermission,
  revokeAllAdminSessions,
  validateCsrfOrigin,
} from "@/lib/auth";
import {
  ensureDatabaseReady,
  formatDisplayDate,
  formatDisplayDateTime,
  writeAuditLog,
} from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { ensureRbacSeeded } from "@/lib/rbac";
import { hashPasswordScrypt } from "@/lib/seed-v1";

async function listStaffPayload(includeSessions: boolean) {
  await ensureDatabaseReady();
  await ensureRbacSeeded();

  const now = new Date();
  const rows = await prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      reportingManager: { select: { id: true, name: true } },
      userRoles: {
        include: { role: { select: { id: true, code: true, name: true, isProtected: true } } },
      },
      _count: {
        select: {
          enquiries: true,
          assignedTickets: true,
        },
      },
      sessions: includeSessions
        ? {
            where: { revokedAt: null, expiresAt: { gt: now } },
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              ipAddress: true,
              userAgent: true,
              createdAt: true,
              expiresAt: true,
            },
          }
        : false,
    },
  });

  return rows.map((s) => {
    const roles = s.userRoles.map((ur) => ur.role);
    const isSuper = roles.some((r) => r.code === "SUPER_ADMIN") || s.role === "SUPER_ADMIN";
    return {
      id: s.id,
      employeeId: s.employeeId,
      name: s.name,
      email: s.email,
      role: (isSuper ? "SUPER_ADMIN" : "STAFF") as "SUPER_ADMIN" | "STAFF",
      primaryRoleCode: roles[0]?.code ?? (isSuper ? "SUPER_ADMIN" : "LEGACY_RESTRICTED"),
      roles,
      department: s.department,
      reportingManagerId: s.reportingManagerId ?? "",
      reportingManagerName: s.reportingManager?.name ?? "",
      legacyRoleNotice: s.legacyRoleNotice,
      active: s.active,
      mfaEnabled: s.mfaEnabled,
      assignedEnquiryCount: s._count.enquiries,
      assignedTicketCount: s._count.assignedTickets,
      activeSessions: includeSessions && Array.isArray(s.sessions)
        ? s.sessions.map((sess) => ({
            id: sess.id,
            ipAddress: sess.ipAddress ?? "Unknown",
            userAgent: sess.userAgent ?? "Browser",
            createdAt: formatDisplayDateTime(sess.createdAt),
            expiresAt: formatDisplayDateTime(sess.expiresAt),
          }))
        : [],
      lastLoginAt: s.lastLoginAt ? formatDisplayDateTime(s.lastLoginAt) : "Never",
      createdAt: formatDisplayDate(s.createdAt),
    };
  });
}

export async function GET() {
  const guard = await requireAdminPermission(["staff.view", "staff.manage"]);
  if (!guard.ok) return guard.response;

  const canManage =
    guard.session.isSuperAdmin || guard.session.permissions.includes("staff.manage");
  const staffUsers = await listStaffPayload(canManage);
  return ok({ staffUsers });
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("staff.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const employeeId = String(body?.employeeId ?? "").trim().slice(0, 40);
  const department = String(body?.department ?? "").trim().slice(0, 60);
  const reportingManagerId = String(body?.reportingManagerId ?? "").trim() || null;

  await ensureDatabaseReady();
  await ensureRbacSeeded();

  const requestedRoleCodes: string[] = Array.isArray(body?.roleCodes)
    ? body.roleCodes.map((x: unknown) => String(x))
    : [String(body?.roleCode ?? (body?.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "SALES_EXECUTIVE"))];

  if (requestedRoleCodes.includes("SUPER_ADMIN") && !guard.session.isSuperAdmin) {
    return fail(
      "Forbidden: Only a Super Admin can create Super Admin accounts.",
      403,
      "PROTECTED_ROLE_ASSIGNMENT"
    );
  }

  if (!name || !email.includes("@") || password.length < 10) {
    return fail(
      "Name, valid email, and password (minimum 10 characters) are required.",
      400,
      "INVALID_STAFF_INPUT"
    );
  }

  const exists = await prisma.adminUser.findUnique({ where: { email } });
  if (exists) {
    return fail("A staff user with this email already exists.", 409, "DUPLICATE_EMAIL");
  }

  const resolvedRoles = await prisma.role.findMany({
    where: { code: { in: requestedRoleCodes }, active: true },
  });
  if (resolvedRoles.length === 0) {
    return fail("Select at least one valid active role.", 400, "INVALID_ROLE");
  }

  const legacyRole = resolvedRoles.some((r) => r.code === "SUPER_ADMIN") ? "SUPER_ADMIN" : "STAFF";

  const created = await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash: hashPasswordScrypt(password),
      role: legacyRole,
      employeeId,
      department,
      reportingManagerId,
      legacyRoleNotice: false,
      active: true,
      mfaEnabled: false,
      userRoles: {
        create: resolvedRoles.map((r) => ({
          roleId: r.id,
          assignedBy: guard.session.email,
        })),
      },
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: created.id,
    action: "Created Staff Account",
    summary: `Created ${created.name} (${created.email}) with roles [${resolvedRoles.map((r) => r.code).join(", ")}].`,
  });

  const staffUsers = await listStaffPayload(true);
  return ok({ staff: staffUsers.find((s) => s.id === created.id), staffUsers });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("staff.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  await ensureDatabaseReady();
  await ensureRbacSeeded();

  const current = await prisma.adminUser.findUnique({
    where: { id },
    include: { userRoles: { include: { role: true } } },
  });
  if (!current) {
    return fail("Staff user not found.", 404);
  }

  if (typeof body?.revokeSessionId === "string" && body.revokeSessionId) {
    await prisma.session.updateMany({
      where: { id: body.revokeSessionId, adminUserId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await writeAuditLog({
      actor: guard.session.displayName,
      adminUserId: guard.session.adminUserId,
      entityType: "Staff",
      entityId: id,
      action: "Revoked Staff Session",
      summary: `Revoked session ${body.revokeSessionId} for ${current.email}.`,
    });
    const staffUsers = await listStaffPayload(true);
    return ok({ staff: staffUsers.find((s) => s.id === id), staffUsers });
  }

  if (body?.revokeAllSessions === true) {
    await revokeAllAdminSessions(id);
    await writeAuditLog({
      actor: guard.session.displayName,
      adminUserId: guard.session.adminUserId,
      entityType: "Staff",
      entityId: id,
      action: "Revoked All Staff Sessions",
      summary: `Revoked all active sessions for ${current.email}.`,
    });
    const staffUsers = await listStaffPayload(true);
    return ok({ staff: staffUsers.find((s) => s.id === id), staffUsers });
  }

  const currentlySuper =
    current.role === "SUPER_ADMIN" ||
    current.userRoles.some((ur) => ur.role.code === "SUPER_ADMIN");

  let nextRoleCodes: string[] | null = null;
  if (Array.isArray(body?.roleCodes)) {
    nextRoleCodes = body.roleCodes.map((x: unknown) => String(x));
  } else if (typeof body?.roleCode === "string" && body.roleCode.trim()) {
    nextRoleCodes = [body.roleCode.trim()];
  } else if (body?.role === "SUPER_ADMIN" || body?.role === "STAFF") {
    nextRoleCodes = [body.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "SALES_EXECUTIVE"];
  }

  if (
    ((nextRoleCodes && nextRoleCodes.includes("SUPER_ADMIN")) || currentlySuper) &&
    !guard.session.isSuperAdmin
  ) {
    return fail(
      "Forbidden: Only a Super Admin can modify or assign Super Admin accounts.",
      403,
      "PROTECTED_ROLE_ASSIGNMENT"
    );
  }

  const willBeSuper = nextRoleCodes
    ? nextRoleCodes.includes("SUPER_ADMIN")
    : currentlySuper;
  const nextActive = typeof body?.active === "boolean" ? body.active : current.active;

  if (currentlySuper && (!willBeSuper || !nextActive)) {
    const otherActiveSupers = await prisma.adminUser.count({
      where: {
        id: { not: id },
        active: true,
        OR: [
          { role: "SUPER_ADMIN" },
          { userRoles: { some: { role: { code: "SUPER_ADMIN" } } } },
        ],
      },
    });
    if (otherActiveSupers === 0) {
      return fail(
        "At least one active Super Admin account must remain enabled.",
        400,
        "LAST_SUPER_ADMIN_PROTECTED"
      );
    }
  }

  const nextPassword = typeof body?.password === "string" ? body.password : "";
  if (nextPassword && nextPassword.length < 10) {
    return fail("New password must be at least 10 characters.", 400);
  }

  let resolvedRoles: { id: string; code: string }[] = [];
  if (nextRoleCodes) {
    resolvedRoles = await prisma.role.findMany({
      where: { code: { in: nextRoleCodes }, active: true },
      select: { id: true, code: true },
    });
    if (resolvedRoles.length === 0) {
      return fail("Select at least one valid active role.", 400);
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.adminUser.update({
      where: { id },
      data: {
        name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : current.name,
        employeeId:
          typeof body?.employeeId === "string" ? body.employeeId.trim().slice(0, 40) : current.employeeId,
        department:
          typeof body?.department === "string" ? body.department.trim().slice(0, 60) : current.department,
        reportingManagerId:
          body?.reportingManagerId !== undefined
            ? String(body.reportingManagerId || "").trim() || null
            : current.reportingManagerId,
        role: nextRoleCodes ? (willBeSuper ? "SUPER_ADMIN" : "STAFF") : current.role,
        legacyRoleNotice: nextRoleCodes ? false : current.legacyRoleNotice,
        active: nextActive,
        ...(nextPassword ? { passwordHash: hashPasswordScrypt(nextPassword) } : {}),
      },
    });

    if (nextRoleCodes) {
      await tx.adminUserRole.deleteMany({ where: { adminUserId: id } });
      await tx.adminUserRole.createMany({
        data: resolvedRoles.map((r) => ({
          adminUserId: id,
          roleId: r.id,
          assignedBy: guard.session.email,
        })),
      });
    }
  });

  if (!nextActive || nextPassword || nextRoleCodes) {
    await revokeAllAdminSessions(id);
  }

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: id,
    action: nextRoleCodes ? "Updated Staff Role & Profile" : "Updated Staff Account",
    summary: `Updated ${current.email} (active=${nextActive}${nextRoleCodes ? `, roles=[${resolvedRoles.map((r) => r.code).join(", ")}]` : ""}).`,
  });

  const staffUsers = await listStaffPayload(true);
  return ok({ staff: staffUsers.find((s) => s.id === id), staffUsers });
}

export async function DELETE(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("staff.manage");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (id === guard.session.adminUserId) {
    return fail("You cannot delete your own active session account.", 400);
  }

  await ensureDatabaseReady();
  const target = await prisma.adminUser.findUnique({
    where: { id },
    include: { userRoles: { include: { role: true } } },
  });
  if (!target) {
    return fail("Staff user not found.", 404);
  }

  const isTargetSuper =
    target.role === "SUPER_ADMIN" ||
    target.userRoles.some((ur) => ur.role.code === "SUPER_ADMIN");

  if (isTargetSuper && !guard.session.isSuperAdmin) {
    return fail("Only a Super Admin can delete a Super Admin account.", 403);
  }

  if (isTargetSuper) {
    const activeSupers = await prisma.adminUser.count({
      where: {
        id: { not: id },
        active: true,
        OR: [
          { role: "SUPER_ADMIN" },
          { userRoles: { some: { role: { code: "SUPER_ADMIN" } } } },
        ],
      },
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

  const staffUsers = await listStaffPayload(true);
  return ok({ deletedId: id, staffUsers });
}
