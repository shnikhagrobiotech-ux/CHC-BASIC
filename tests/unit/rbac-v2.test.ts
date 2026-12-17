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
  VALID_PERMISSION_CODES,
} from "@/lib/rbac";

const hasPostgres = (process.env.DATABASE_URL ?? "").startsWith("postgres");

describe("Admin RBAC V2.1 Granular Permission & Scope Matrix", () => {
  it("defines all 6 system roles + LEGACY_RESTRICTED and 49 granular permissions", () => {
    const codes = SYSTEM_ROLES.map((r) => r.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        "SUPER_ADMIN",
        "OPERATIONS_MANAGER",
        "SALES_EXECUTIVE",
        "WEBSITE_MANAGER",
        "CONTENT_EXECUTIVE",
        "SUPPORT_EXECUTIVE",
        "LEGACY_RESTRICTED",
      ])
    );
    expect(SYSTEM_PERMISSIONS.length).toBe(49);

    for (const code of [
      "products.view",
      "products.create",
      "products.edit",
      "products.publish",
      "products.delete",
      "banks.view",
      "banks.create",
      "banks.edit",
      "banks.publish",
      "banks.delete",
      "faqs.edit",
      "faqs.publish",
      "seo.edit",
      "seo.publish",
    ]) {
      expect(VALID_PERMISSION_CODES.has(code)).toBe(true);
    }
  });

  it("enforces role boundaries on all 6 predefined roles and legacy migration role", () => {
    const byCode = new Map(SYSTEM_ROLES.map((r) => [r.code, r]));

    // Sales Executive: ASSIGNED enquiries/customers, no assign/export/CMS
    const sales = byCode.get("SALES_EXECUTIVE")!;
    expect(sales.enquiryScope).toBe("ASSIGNED");
    expect(sales.customerScope).toBe("ASSIGNED");
    expect(sales.supportScope).toBe("NONE");
    expect(sales.permissions).not.toContain("enquiries.assign");
    expect(sales.permissions).not.toContain("enquiries.export");
    expect(sales.permissions).not.toContain("homepage.publish");

    // Website Manager: NONE customer/enquiry/support scope (zero PII)
    const web = byCode.get("WEBSITE_MANAGER")!;
    expect(web.enquiryScope).toBe("NONE");
    expect(web.customerScope).toBe("NONE");
    expect(web.supportScope).toBe("NONE");
    expect(web.permissions).not.toContain("customers.view");
    expect(web.permissions).toContain("products.publish");
    expect(web.permissions).toContain("banks.publish");
    expect(web.permissions).toContain("faqs.publish");
    expect(web.permissions).toContain("seo.publish");
    expect(web.permissions).toContain("blogs.publish");

    // Content Executive: draft creation only, no publish or delete permissions
    const content = byCode.get("CONTENT_EXECUTIVE")!;
    expect(content.enquiryScope).toBe("NONE");
    expect(content.customerScope).toBe("NONE");
    expect(content.permissions).toContain("products.create");
    expect(content.permissions).toContain("banks.create");
    expect(content.permissions).toContain("blogs.create");
    expect(content.permissions).not.toContain("products.publish");
    expect(content.permissions).not.toContain("products.delete");
    expect(content.permissions).not.toContain("banks.publish");
    expect(content.permissions).not.toContain("banks.delete");
    expect(content.permissions).not.toContain("faqs.publish");
    expect(content.permissions).not.toContain("seo.publish");
    expect(content.permissions).not.toContain("blogs.publish");
    expect(content.permissions).not.toContain("homepage.publish");
    expect(content.permissions).not.toContain("services.publish");

    // Support Executive: ASSIGNED support & customer, no CSV export
    const support = byCode.get("SUPPORT_EXECUTIVE")!;
    expect(support.enquiryScope).toBe("NONE");
    expect(support.supportScope).toBe("ASSIGNED");
    expect(support.customerScope).toBe("ASSIGNED");
    expect(support.permissions).toContain("support.reply");
    expect(support.permissions).not.toContain("customers.export");
    expect(support.permissions).not.toContain("enquiries.export");

    // Operations Manager: cannot manage staff, roles, audit, or settings
    const ops = byCode.get("OPERATIONS_MANAGER")!;
    expect(ops.permissions).toContain("enquiries.assign");
    expect(ops.permissions).toContain("staff.view");
    expect(ops.permissions).not.toContain("staff.manage");
    expect(ops.permissions).not.toContain("roles.manage");
    expect(ops.permissions).not.toContain("audit.view");
    expect(ops.permissions).not.toContain("settings.manage");

    // Legacy Restricted Staff: minimal read-only assigned view
    const legacy = byCode.get("LEGACY_RESTRICTED")!;
    expect(legacy.enquiryScope).toBe("ASSIGNED");
    expect(legacy.customerScope).toBe("NONE");
    expect(legacy.permissions).toEqual(["dashboard.view", "enquiries.view", "support.view"]);

    // Protected Super Admin capabilities
    expect(SUPER_ONLY_PERMISSION_CODES.has("staff.manage")).toBe(true);
    expect(SUPER_ONLY_PERMISSION_CODES.has("roles.manage")).toBe(true);
    expect(SUPER_ONLY_PERMISSION_CODES.has("audit.view")).toBe(true);
    expect(SUPER_ONLY_PERMISSION_CODES.has("settings.manage")).toBe(true);
    expect(VALID_PERMISSION_CODES.has("fake.escalation")).toBe(false);
  });

  it("builds record-level Prisma filters for ALL, TEAM, ASSIGNED, and NONE", () => {
    expect(buildEnquiryWhereScope("adm_1", "ALL")).toEqual({});
    expect(buildEnquiryWhereScope("adm_1", "ASSIGNED")).toEqual({ assignedStaffId: "adm_1" });
    expect(buildEnquiryWhereScope("adm_1", "NONE")).toEqual({ id: "__none__" });
    expect(buildCustomerWhereScope("adm_1", "NONE", "NONE", "NONE")).toEqual({ id: "__none__" });
    expect(buildSupportWhereScope("adm_1", "ASSIGNED")).toEqual({ assignedStaffId: "adm_1" });
  });

  it.runIf(hasPostgres)(
    "seeds all 49 RBAC permissions in PostgreSQL and resolves effective access",
    async () => {
      await ensureRbacSeeded(true);
      const roleCount = await prisma.role.count();
      const permCount = await prisma.permission.count();
      expect(roleCount).toBeGreaterThanOrEqual(7);
      expect(permCount).toBe(49);

      const firstAdmin = await prisma.adminUser.findFirst({ select: { id: true } });
      if (firstAdmin) {
        const access = await resolveAdminEffectiveAccess(firstAdmin.id);
        expect(access.permissions.length).toBeGreaterThan(0);
      }
    },
    30_000
  );
});
