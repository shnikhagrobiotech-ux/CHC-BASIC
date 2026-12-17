import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  buildCustomerWhereScope,
  buildEnquiryWhereScope,
  buildSupportWhereScope,
  ensureRbacSeeded,
  resolveAdminEffectiveAccess,
  SUPER_ONLY_PERMISSION_CODES,
  SYSTEM_PERMISSIONS,
  SYSTEM_ROLES,
} from "@/lib/rbac";

const hasPostgres = (process.env.DATABASE_URL ?? "").startsWith("postgres");

describe("Admin RBAC V2 Role & Scope Matrix", () => {
  it("defines all 6 system roles plus LEGACY_RESTRICTED and 38 granular permissions", () => {
    const codes = SYSTEM_ROLES.map((r) => r.code);
    expect(codes).toContain("SUPER_ADMIN");
    expect(codes).toContain("OPERATIONS_MANAGER");
    expect(codes).toContain("SALES_EXECUTIVE");
    expect(codes).toContain("WEBSITE_MANAGER");
    expect(codes).toContain("CONTENT_EXECUTIVE");
    expect(codes).toContain("SUPPORT_EXECUTIVE");
    expect(codes).toContain("LEGACY_RESTRICTED");
    expect(SYSTEM_PERMISSIONS.length).toBe(38);
  });

  it("enforces role boundaries on predefined roles", () => {
    const byCode = new Map(SYSTEM_ROLES.map((r) => [r.code, r]));

    // Sales Executive: ASSIGNED enquiries/customers, no export, no CMS
    const sales = byCode.get("SALES_EXECUTIVE")!;
    expect(sales.enquiryScope).toBe("ASSIGNED");
    expect(sales.customerScope).toBe("ASSIGNED");
    expect(sales.permissions).not.toContain("enquiries.export");
    expect(sales.permissions).not.toContain("homepage.publish");

    // Website Manager: NONE customer/enquiry scope (never receives customer PII)
    const web = byCode.get("WEBSITE_MANAGER")!;
    expect(web.enquiryScope).toBe("NONE");
    expect(web.customerScope).toBe("NONE");
    expect(web.permissions).not.toContain("customers.view");
    expect(web.permissions).toContain("blogs.publish");

    // Content Executive: cannot publish directly
    const content = byCode.get("CONTENT_EXECUTIVE")!;
    expect(content.permissions).toContain("blogs.create");
    expect(content.permissions).toContain("blogs.edit");
    expect(content.permissions).not.toContain("blogs.publish");
    expect(content.permissions).not.toContain("homepage.publish");
    expect(content.permissions).not.toContain("services.publish");

    // Support Executive: ASSIGNED support, no customer export
    const support = byCode.get("SUPPORT_EXECUTIVE")!;
    expect(support.supportScope).toBe("ASSIGNED");
    expect(support.permissions).toContain("support.reply");
    expect(support.permissions).not.toContain("customers.export");

    // Operations Manager: cannot manage staff or roles or create SUPER_ADMIN
    const ops = byCode.get("OPERATIONS_MANAGER")!;
    expect(ops.permissions).toContain("enquiries.assign");
    expect(ops.permissions).not.toContain("staff.manage");
    expect(ops.permissions).not.toContain("roles.manage");

    // Protected Super Admin permissions
    expect(SUPER_ONLY_PERMISSION_CODES.has("staff.manage")).toBe(true);
    expect(SUPER_ONLY_PERMISSION_CODES.has("roles.manage")).toBe(true);
    expect(SUPER_ONLY_PERMISSION_CODES.has("audit.view")).toBe(true);
    expect(SUPER_ONLY_PERMISSION_CODES.has("settings.manage")).toBe(true);
  });

  it("builds record-level Prisma filters for ALL, TEAM, ASSIGNED, and NONE", () => {
    expect(buildEnquiryWhereScope("adm_1", "ALL")).toEqual({});
    expect(buildEnquiryWhereScope("adm_1", "ASSIGNED")).toEqual({ assignedStaffId: "adm_1" });
    expect(buildEnquiryWhereScope("adm_1", "NONE")).toEqual({ id: "__none__" });
    expect(buildCustomerWhereScope("adm_1", "NONE", "NONE", "NONE")).toEqual({ id: "__none__" });
    expect(buildSupportWhereScope("adm_1", "ASSIGNED")).toEqual({ assignedStaffId: "adm_1" });
  });

  it.runIf(hasPostgres)(
    "seeds RBAC tables in PostgreSQL and resolves effective access",
    async () => {
      await ensureRbacSeeded(true);
      const roleCount = await prisma.role.count();
      const permCount = await prisma.permission.count();
      expect(roleCount).toBeGreaterThanOrEqual(7);
      expect(permCount).toBe(38);

      const firstAdmin = await prisma.adminUser.findFirst({ select: { id: true } });
      if (firstAdmin) {
        const access = await resolveAdminEffectiveAccess(firstAdmin.id);
        expect(access.permissions.length).toBeGreaterThan(0);
      }
    },
    30_000
  );
});
