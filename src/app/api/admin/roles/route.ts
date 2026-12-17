import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import {
  ensureRbacSeeded,
  SUPER_ONLY_PERMISSION_CODES,
  VALID_PERMISSION_CODES,
  type DataScope,
} from "@/lib/rbac";

const VALID_SCOPES = new Set<DataScope>(["ALL", "TEAM", "ASSIGNED", "NONE"]);

function normalizeRoleCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

async function listRolesPayload() {
  await ensureRbacSeeded();
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      orderBy: [{ isProtected: "desc" }, { isSystem: "desc" }, { name: "asc" }],
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { userRoles: true } },
      },
    }),
    prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { action: "asc" }],
    }),
  ]);

  return {
    roles: roles.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      isProtected: r.isProtected,
      active: r.active,
      enquiryScope: r.enquiryScope as DataScope,
      customerScope: r.customerScope as DataScope,
      supportScope: r.supportScope as DataScope,
      assignedStaffCount: r._count.userRoles,
      permissions: r.permissions.map((p) => p.permission.code).sort(),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
    permissions: permissions.map((p) => ({
      id: p.id,
      code: p.code,
      module: p.module,
      action: p.action,
      label: p.label,
      isSuperOnly: p.isSuperOnly,
    })),
  };
}

export async function GET() {
  const guard = await requireAdminPermission(["roles.manage", "staff.manage"]);
  if (!guard.ok) return guard.response;
  const payload = await listRolesPayload();
  return ok(payload);
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("roles.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const code = normalizeRoleCode(String(body?.code || name));
  const description = String(body?.description ?? "").trim().slice(0, 300);
  const enquiryScope = String(body?.enquiryScope ?? "NONE").toUpperCase() as DataScope;
  const customerScope = String(body?.customerScope ?? "NONE").toUpperCase() as DataScope;
  const supportScope = String(body?.supportScope ?? "NONE").toUpperCase() as DataScope;
  const permCodes: string[] = Array.isArray(body?.permissions)
    ? body.permissions.map((x: unknown) => String(x))
    : [];

  if (name.length < 2 || code.length < 2) {
    return fail("Role name and code are required.", 400);
  }
  if (
    !VALID_SCOPES.has(enquiryScope) ||
    !VALID_SCOPES.has(customerScope) ||
    !VALID_SCOPES.has(supportScope)
  ) {
    return fail("Invalid data access scope.", 400);
  }

  const invalidPerms = permCodes.filter((c) => !VALID_PERMISSION_CODES.has(c));
  if (invalidPerms.length > 0) {
    return fail(
      `Invalid or unrecognized permission code(s): ${invalidPerms.join(", ")}.`,
      400,
      "INVALID_PERMISSIONS"
    );
  }

  // Prevent custom roles from granting protected Super Admin capabilities
  const forbiddenPerms = permCodes.filter((c) => SUPER_ONLY_PERMISSION_CODES.has(c));
  if (forbiddenPerms.length > 0) {
    return fail(
      `Custom roles cannot grant protected Super Admin permissions (${forbiddenPerms.join(", ")}).`,
      403,
      "PROTECTED_PERMISSION_FORBIDDEN"
    );
  }

  await ensureRbacSeeded();
  const conflict = await prisma.role.findUnique({ where: { code } });
  if (conflict) {
    return fail(`Role code "${code}" already exists.`, 409);
  }

  const validPerms = await prisma.permission.findMany({
    where: { code: { in: permCodes } },
  });

  const created = await prisma.role.create({
    data: {
      code,
      name,
      description,
      isSystem: false,
      isProtected: false,
      active: true,
      enquiryScope,
      customerScope,
      supportScope,
      permissions: {
        create: validPerms.map((p) => ({ permissionId: p.id })),
      },
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Role",
    entityId: created.id,
    action: "Created Custom Role",
    summary: `Created role "${created.name}" (${created.code}) with ${validPerms.length} permissions.`,
  });

  return ok(await listRolesPayload());
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("roles.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "").trim();
  const target = await prisma.role.findUnique({ where: { id } });
  if (!target) {
    return fail("Role not found.", 404);
  }
  if (target.isProtected) {
    return fail(
      "The Super Admin system role is protected against modification.",
      403,
      "PROTECTED_ROLE"
    );
  }

  const enquiryScope = body?.enquiryScope
    ? (String(body.enquiryScope).toUpperCase() as DataScope)
    : (target.enquiryScope as DataScope);
  const customerScope = body?.customerScope
    ? (String(body.customerScope).toUpperCase() as DataScope)
    : (target.customerScope as DataScope);
  const supportScope = body?.supportScope
    ? (String(body.supportScope).toUpperCase() as DataScope)
    : (target.supportScope as DataScope);

  if (
    !VALID_SCOPES.has(enquiryScope) ||
    !VALID_SCOPES.has(customerScope) ||
    !VALID_SCOPES.has(supportScope)
  ) {
    return fail("Invalid data access scope.", 400);
  }

  const permCodes: string[] | null = Array.isArray(body?.permissions)
    ? body.permissions.map((x: unknown) => String(x))
    : null;

  if (permCodes) {
    const invalidPerms = permCodes.filter((c) => !VALID_PERMISSION_CODES.has(c));
    if (invalidPerms.length > 0) {
      return fail(
        `Invalid or unrecognized permission code(s): ${invalidPerms.join(", ")}.`,
        400,
        "INVALID_PERMISSIONS"
      );
    }
    const forbiddenPerms = permCodes.filter((c) => SUPER_ONLY_PERMISSION_CODES.has(c));
    if (forbiddenPerms.length > 0) {
      return fail(
        `Only SUPER_ADMIN may hold protected permissions (${forbiddenPerms.join(", ")}).`,
        403,
        "PROTECTED_PERMISSION_FORBIDDEN"
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.role.update({
      where: { id },
      data: {
        name: typeof body?.name === "string" && body.name.trim() ? body.name.trim() : target.name,
        description:
          typeof body?.description === "string"
            ? body.description.trim().slice(0, 300)
            : target.description,
        active: typeof body?.active === "boolean" ? body.active : target.active,
        enquiryScope,
        customerScope,
        supportScope,
      },
    });

    if (permCodes) {
      const validPerms = await tx.permission.findMany({
        where: { code: { in: permCodes } },
      });
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (validPerms.length > 0) {
        await tx.rolePermission.createMany({
          data: validPerms.map((p) => ({ roleId: id, permissionId: p.id })),
        });
      }
    }
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Role",
    entityId: id,
    action: "Updated Role Permissions",
    summary: `Updated role "${target.name}" (${target.code}).`,
  });

  return ok(await listRolesPayload());
}

export async function DELETE(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("roles.manage");
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { userRoles: true } } },
  });
  if (!target) {
    return fail("Role not found.", 404);
  }
  if (target.isSystem || target.isProtected) {
    return fail("System roles cannot be deleted.", 403, "SYSTEM_ROLE_PROTECTED");
  }
  if (target._count.userRoles > 0) {
    return fail(
      "Reassign staff members from this role before deleting it.",
      409,
      "ROLE_IN_USE"
    );
  }

  await prisma.role.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Role",
    entityId: id,
    action: "Deleted Custom Role",
    summary: `Deleted custom role "${target.name}" (${target.code}).`,
  });

  return ok(await listRolesPayload());
}
