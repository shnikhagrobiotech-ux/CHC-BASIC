import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type DataScope = "ALL" | "TEAM" | "ASSIGNED" | "NONE";

export interface PermissionDef {
  code: string;
  module: string;
  action: string;
  label: string;
  isSuperOnly?: boolean;
}

export interface SystemRoleDef {
  code: string;
  name: string;
  description: string;
  isProtected?: boolean;
  enquiryScope: DataScope;
  customerScope: DataScope;
  supportScope: DataScope;
  permissions: string[];
}

export const SCOPE_RANK: Record<DataScope, number> = {
  NONE: 0,
  ASSIGNED: 1,
  TEAM: 2,
  ALL: 3,
};

export function maxScope(a: DataScope, b: DataScope): DataScope {
  return SCOPE_RANK[a] >= SCOPE_RANK[b] ? a : b;
}

export const SYSTEM_PERMISSIONS: PermissionDef[] = [
  { code: "dashboard.view", module: "dashboard", action: "view", label: "View role dashboard" },

  { code: "enquiries.view", module: "enquiries", action: "view", label: "View enquiries" },
  { code: "enquiries.create", module: "enquiries", action: "create", label: "Create enquiries" },
  { code: "enquiries.edit", module: "enquiries", action: "edit", label: "Edit enquiries & notes" },
  { code: "enquiries.assign", module: "enquiries", action: "assign", label: "Assign enquiries to staff" },
  { code: "enquiries.delete", module: "enquiries", action: "delete", label: "Delete enquiries" },
  { code: "enquiries.export", module: "enquiries", action: "export", label: "Export enquiries CSV" },

  { code: "customers.view", module: "customers", action: "view", label: "View customer records" },
  { code: "customers.edit", module: "customers", action: "edit", label: "Update customer status" },
  { code: "customers.export", module: "customers", action: "export", label: "Export customers CSV" },

  { code: "services.create", module: "services", action: "create", label: "Create services" },
  { code: "services.edit", module: "services", action: "edit", label: "Edit service drafts" },
  { code: "services.publish", module: "services", action: "publish", label: "Publish / unpublish services" },

  { code: "products.view", module: "products", action: "view", label: "View financial products" },
  { code: "products.create", module: "products", action: "create", label: "Create product drafts" },
  { code: "products.edit", module: "products", action: "edit", label: "Edit product drafts" },
  { code: "products.publish", module: "products", action: "publish", label: "Publish / unpublish products" },
  { code: "products.delete", module: "products", action: "delete", label: "Delete products" },

  { code: "banks.view", module: "banks", action: "view", label: "View bank directory" },
  { code: "banks.create", module: "banks", action: "create", label: "Create bank drafts" },
  { code: "banks.edit", module: "banks", action: "edit", label: "Edit bank drafts" },
  { code: "banks.publish", module: "banks", action: "publish", label: "Publish / verify banks" },
  { code: "banks.delete", module: "banks", action: "delete", label: "Delete banks" },

  { code: "homepage.edit", module: "homepage", action: "edit", label: "Edit homepage drafts" },
  { code: "homepage.publish", module: "homepage", action: "publish", label: "Publish homepage live" },
  { code: "homepage.rollback", module: "homepage", action: "rollback", label: "Rollback homepage revisions" },

  { code: "pages.edit", module: "pages", action: "edit", label: "Edit CMS page drafts" },
  { code: "pages.publish", module: "pages", action: "publish", label: "Publish / delete CMS pages" },

  { code: "banners.edit", module: "banners", action: "edit", label: "Create / edit banner drafts" },
  { code: "banners.publish", module: "banners", action: "publish", label: "Publish / activate banners" },

  { code: "navigation.edit", module: "navigation", action: "edit", label: "Edit navigation menus" },

  { code: "media.upload", module: "media", action: "upload", label: "Upload media assets" },
  { code: "media.delete", module: "media", action: "delete", label: "Delete media assets" },

  { code: "blogs.create", module: "blogs", action: "create", label: "Create blog drafts" },
  { code: "blogs.edit", module: "blogs", action: "edit", label: "Edit blog drafts & submit for review" },
  { code: "blogs.publish", module: "blogs", action: "publish", label: "Approve, publish & archive blogs" },

  { code: "faqs.edit", module: "faqs", action: "edit", label: "Create / edit FAQ drafts" },
  { code: "faqs.publish", module: "faqs", action: "publish", label: "Publish / delete FAQs" },
  { code: "seo.edit", module: "seo", action: "edit", label: "View & prepare SEO metadata" },
  { code: "seo.publish", module: "seo", action: "publish", label: "Publish global SEO settings" },

  { code: "support.view", module: "support", action: "view", label: "View support tickets" },
  { code: "support.reply", module: "support", action: "reply", label: "Reply to support tickets" },
  { code: "support.assign", module: "support", action: "assign", label: "Assign support tickets" },
  { code: "support.close", module: "support", action: "close", label: "Resolve / close tickets" },

  { code: "staff.view", module: "staff", action: "view", label: "View staff directory" },
  { code: "staff.manage", module: "staff", action: "manage", label: "Create, edit & suspend staff", isSuperOnly: true },
  { code: "roles.manage", module: "roles", action: "manage", label: "Create & edit roles/permissions", isSuperOnly: true },
  { code: "audit.view", module: "audit", action: "view", label: "View immutable audit logs", isSuperOnly: true },
  { code: "settings.manage", module: "settings", action: "manage", label: "Manage site & security settings", isSuperOnly: true },
];

export const VALID_PERMISSION_CODES = new Set(
  SYSTEM_PERMISSIONS.map((p) => p.code)
);

export const SUPER_ONLY_PERMISSION_CODES = new Set(
  SYSTEM_PERMISSIONS.filter((p) => p.isSuperOnly).map((p) => p.code)
);

export const SYSTEM_ROLES: SystemRoleDef[] = [
  {
    code: "SUPER_ADMIN",
    name: "Super Admin",
    description: "Full administrative, security, CMS publishing, and role governance access.",
    isProtected: true,
    enquiryScope: "ALL",
    customerScope: "ALL",
    supportScope: "ALL",
    permissions: SYSTEM_PERMISSIONS.map((p) => p.code),
  },
  {
    code: "OPERATIONS_MANAGER",
    name: "Operations Manager",
    description: "Oversees enquiry pipeline, team assignments, customer records, and support escalations.",
    enquiryScope: "ALL",
    customerScope: "ALL",
    supportScope: "ALL",
    permissions: [
      "dashboard.view",
      "enquiries.view",
      "enquiries.create",
      "enquiries.edit",
      "enquiries.assign",
      "enquiries.export",
      "customers.view",
      "customers.edit",
      "customers.export",
      "support.view",
      "support.reply",
      "support.assign",
      "support.close",
      "staff.view",
    ],
  },
  {
    code: "SALES_EXECUTIVE",
    name: "Sales Executive",
    description: "Handles assigned callback enquiries and related customer follow-ups.",
    enquiryScope: "ASSIGNED",
    customerScope: "ASSIGNED",
    supportScope: "NONE",
    permissions: [
      "dashboard.view",
      "enquiries.view",
      "enquiries.create",
      "enquiries.edit",
      "customers.view",
    ],
  },
  {
    code: "WEBSITE_MANAGER",
    name: "Website Manager",
    description: "Reviews, approves, publishes, and rolls back website CMS content without customer PII access.",
    enquiryScope: "NONE",
    customerScope: "NONE",
    supportScope: "NONE",
    permissions: [
      "dashboard.view",
      "services.create",
      "services.edit",
      "services.publish",
      "products.view",
      "products.create",
      "products.edit",
      "products.publish",
      "banks.view",
      "banks.create",
      "banks.edit",
      "banks.publish",
      "homepage.edit",
      "homepage.publish",
      "homepage.rollback",
      "pages.edit",
      "pages.publish",
      "banners.edit",
      "banners.publish",
      "navigation.edit",
      "media.upload",
      "media.delete",
      "blogs.create",
      "blogs.edit",
      "blogs.publish",
      "faqs.edit",
      "faqs.publish",
      "seo.edit",
      "seo.publish",
    ],
  },
  {
    code: "CONTENT_EXECUTIVE",
    name: "Content Executive",
    description: "Creates and edits content drafts and submits them for Website Manager approval.",
    enquiryScope: "NONE",
    customerScope: "NONE",
    supportScope: "NONE",
    permissions: [
      "dashboard.view",
      "services.create",
      "services.edit",
      "products.view",
      "products.create",
      "products.edit",
      "banks.view",
      "banks.create",
      "banks.edit",
      "pages.edit",
      "banners.edit",
      "media.upload",
      "blogs.create",
      "blogs.edit",
      "faqs.edit",
      "seo.edit",
    ],
  },
  {
    code: "SUPPORT_EXECUTIVE",
    name: "Support Executive",
    description: "Responds to and resolves assigned customer support tickets without bulk exports.",
    enquiryScope: "NONE",
    customerScope: "ASSIGNED",
    supportScope: "ASSIGNED",
    permissions: [
      "dashboard.view",
      "support.view",
      "support.reply",
      "support.close",
      "customers.view",
    ],
  },
  {
    code: "LEGACY_RESTRICTED",
    name: "Legacy Restricted Staff",
    description: "Restricted migration role for existing STAFF accounts pending explicit role assignment.",
    enquiryScope: "ASSIGNED",
    customerScope: "NONE",
    supportScope: "ASSIGNED",
    permissions: ["dashboard.view", "enquiries.view", "support.view"],
  },
];

declare global {
  var __chcRbacSeededPromise: Promise<void> | undefined;
}

export async function ensureRbacSeeded(force = false): Promise<void> {
  if (!force && globalThis.__chcRbacSeededPromise) {
    return globalThis.__chcRbacSeededPromise;
  }

  const run = async () => {
    const existingPerms = await prisma.permission.findMany({ select: { id: true, code: true } });
    const existingPermCodes = new Set(existingPerms.map((p) => p.code));
    const missingPerms = SYSTEM_PERMISSIONS.filter((p) => !existingPermCodes.has(p.code));
    if (missingPerms.length > 0) {
      await prisma.permission.createMany({
        data: missingPerms.map((p) => ({
          code: p.code,
          module: p.module,
          action: p.action,
          label: p.label,
          isSuperOnly: Boolean(p.isSuperOnly),
        })),
        skipDuplicates: true,
      });
    }

    const allPerms =
      missingPerms.length > 0 ? await prisma.permission.findMany({ select: { id: true, code: true } }) : existingPerms;
    const permMap = new Map(allPerms.map((p) => [p.code, p.id]));

    for (const roleDef of SYSTEM_ROLES) {
      const existing = await prisma.role.findUnique({ where: { code: roleDef.code } });
      if (!existing) {
        const created = await prisma.role.create({
          data: {
            code: roleDef.code,
            name: roleDef.name,
            description: roleDef.description,
            isSystem: true,
            isProtected: Boolean(roleDef.isProtected),
            active: true,
            enquiryScope: roleDef.enquiryScope,
            customerScope: roleDef.customerScope,
            supportScope: roleDef.supportScope,
          },
        });
        const permIds = roleDef.permissions
          .map((c) => permMap.get(c))
          .filter((id): id is string => Boolean(id));
        if (permIds.length > 0) {
          await prisma.rolePermission.createMany({
            data: permIds.map((permissionId) => ({ roleId: created.id, permissionId })),
            skipDuplicates: true,
          });
        }
      } else if (existing.isProtected) {
        // Ensure protected SUPER_ADMIN role always keeps full system permissions
        const permIds = SYSTEM_PERMISSIONS.map((p) => permMap.get(p.code)).filter(
          (id): id is string => Boolean(id)
        );
        await prisma.rolePermission.createMany({
          data: permIds.map((permissionId) => ({ roleId: existing.id, permissionId })),
          skipDuplicates: true,
        });
      } else if (existing.isSystem) {
        // Keep system role permissions synchronized with SYSTEM_ROLES definitions
        const permIds = roleDef.permissions
          .map((c) => permMap.get(c))
          .filter((id): id is string => Boolean(id));
        await prisma.rolePermission.createMany({
          data: permIds.map((permissionId) => ({ roleId: existing.id, permissionId })),
          skipDuplicates: true,
        });
      }
    }

    // Safely migrate any existing AdminUser without an AdminUserRole row
    const usersWithoutRoles = await prisma.adminUser.findMany({
      where: { userRoles: { none: {} } },
      select: { id: true, role: true },
    });

    if (usersWithoutRoles.length > 0) {
      const [superRole, legacyRole] = await Promise.all([
        prisma.role.findUnique({ where: { code: "SUPER_ADMIN" } }),
        prisma.role.findUnique({ where: { code: "LEGACY_RESTRICTED" } }),
      ]);
      for (const u of usersWithoutRoles) {
        const targetRole = u.role === "SUPER_ADMIN" ? superRole : legacyRole;
        if (targetRole) {
          await prisma.adminUserRole.create({
            data: {
              adminUserId: u.id,
              roleId: targetRole.id,
              assignedBy: "System Migration",
            },
          });
          if (u.role !== "SUPER_ADMIN") {
            await prisma.adminUser.update({
              where: { id: u.id },
              data: { legacyRoleNotice: true },
            });
          }
        }
      }
    }
  };

  globalThis.__chcRbacSeededPromise = run().catch((err) => {
    globalThis.__chcRbacSeededPromise = undefined;
    throw err;
  });
  return globalThis.__chcRbacSeededPromise;
}

export interface EffectiveAdminAccess {
  roleCodes: string[];
  roleNames: string[];
  primaryRoleCode: string;
  isSuperAdmin: boolean;
  permissions: string[];
  enquiryScope: DataScope;
  customerScope: DataScope;
  supportScope: DataScope;
}

export async function resolveAdminEffectiveAccess(
  adminUserId: string
): Promise<EffectiveAdminAccess> {
  await ensureRbacSeeded();
  const assignments = await prisma.adminUserRole.findMany({
    where: {
      adminUserId,
      role: { active: true },
    },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  if (assignments.length === 0) {
    return {
      roleCodes: [],
      roleNames: [],
      primaryRoleCode: "NONE",
      isSuperAdmin: false,
      permissions: [],
      enquiryScope: "NONE",
      customerScope: "NONE",
      supportScope: "NONE",
    };
  }

  const roleCodes = assignments.map((a) => a.role.code);
  const roleNames = assignments.map((a) => a.role.name);
  const isSuperAdmin = roleCodes.includes("SUPER_ADMIN");
  const permSet = new Set<string>();
  let enquiryScope: DataScope = "NONE";
  let customerScope: DataScope = "NONE";
  let supportScope: DataScope = "NONE";

  for (const a of assignments) {
    enquiryScope = maxScope(enquiryScope, (a.role.enquiryScope as DataScope) || "NONE");
    customerScope = maxScope(customerScope, (a.role.customerScope as DataScope) || "NONE");
    supportScope = maxScope(supportScope, (a.role.supportScope as DataScope) || "NONE");
    for (const rp of a.role.permissions) {
      permSet.add(rp.permission.code);
    }
  }

  if (isSuperAdmin) {
    for (const p of SYSTEM_PERMISSIONS) permSet.add(p.code);
    enquiryScope = "ALL";
    customerScope = "ALL";
    supportScope = "ALL";
  }

  return {
    roleCodes,
    roleNames,
    primaryRoleCode: isSuperAdmin ? "SUPER_ADMIN" : roleCodes[0] || "LEGACY_RESTRICTED",
    isSuperAdmin,
    permissions: Array.from(permSet).sort(),
    enquiryScope,
    customerScope,
    supportScope,
  };
}

export function buildEnquiryWhereScope(
  adminUserId: string,
  scope: DataScope
): Prisma.EnquiryWhereInput {
  switch (scope) {
    case "ALL":
      return {};
    case "TEAM":
      return {
        OR: [
          { assignedStaffId: adminUserId },
          { assignedAdmin: { reportingManagerId: adminUserId } },
        ],
      };
    case "ASSIGNED":
      return { assignedStaffId: adminUserId };
    case "NONE":
    default:
      return { id: "__none__" };
  }
}

export function buildSupportWhereScope(
  adminUserId: string,
  scope: DataScope
): Prisma.SupportRequestWhereInput {
  switch (scope) {
    case "ALL":
      return {};
    case "TEAM":
      return {
        OR: [
          { assignedStaffId: adminUserId },
          { assignedAdmin: { reportingManagerId: adminUserId } },
        ],
      };
    case "ASSIGNED":
      return { assignedStaffId: adminUserId };
    case "NONE":
    default:
      return { id: "__none__" };
  }
}

export function buildCustomerWhereScope(
  adminUserId: string,
  customerScope: DataScope,
  enquiryScope: DataScope,
  supportScope: DataScope
): Prisma.CustomerWhereInput {
  if (customerScope === "ALL") return {};
  if (customerScope === "NONE") return { id: "__none__" };

  const orConditions: Prisma.CustomerWhereInput[] = [];
  if (enquiryScope === "ASSIGNED" || enquiryScope === "TEAM") {
    orConditions.push({
      enquiries: { some: buildEnquiryWhereScope(adminUserId, enquiryScope) },
    });
  }
  if (supportScope === "ASSIGNED" || supportScope === "TEAM") {
    orConditions.push({
      supportRequests: { some: buildSupportWhereScope(adminUserId, supportScope) },
    });
  }
  if (orConditions.length === 0) return { id: "__none__" };
  return { OR: orConditions };
}
