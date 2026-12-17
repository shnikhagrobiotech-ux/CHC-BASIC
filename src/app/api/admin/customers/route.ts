import { NextRequest, NextResponse } from "next/server";
import { fail, ok, requireAdminPermission, validateCsrfOrigin } from "@/lib/auth";
import { ensureDatabaseReady, formatDisplayDate, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { buildCustomerWhereScope } from "@/lib/rbac";
import { escapeCsvCell } from "@/lib/sanitize";

async function listScopedCustomers(
  adminUserId: string,
  customerScope: "ALL" | "TEAM" | "ASSIGNED" | "NONE",
  enquiryScope: "ALL" | "TEAM" | "ASSIGNED" | "NONE",
  supportScope: "ALL" | "TEAM" | "ASSIGNED" | "NONE"
) {
  await ensureDatabaseReady();
  const where = buildCustomerWhereScope(
    adminUserId,
    customerScope,
    enquiryScope,
    supportScope
  );
  const rows = await prisma.customer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { enquiries: true, supportRequests: true } } },
  });
  const supportOnlyView =
    customerScope === "ASSIGNED" && enquiryScope === "NONE" && supportScope !== "NONE";

  return rows.map((c) => ({
    id: c.id,
    fullName: c.fullName,
    mobileNo: c.mobileNo ?? "",
    mobileVerified: c.mobileVerified,
    emailId: c.emailId ?? "",
    emailVerified: c.emailVerified,
    authProvider: supportOnlyView ? "" : c.authProvider,
    city: c.city,
    source: supportOnlyView ? "" : c.source,
    status: c.status as "Active" | "Inactive",
    enquiryCount: supportOnlyView ? 0 : c._count.enquiries,
    ticketCount: c._count.supportRequests,
    registeredAt: formatDisplayDate(c.registeredAt),
  }));
}

export async function GET(request: NextRequest) {
  const exportCsv = request.nextUrl.searchParams.get("export") === "csv";
  const guard = await requireAdminPermission(
    exportCsv ? "customers.export" : "customers.view"
  );
  if (!guard.ok) return guard.response;

  const s = guard.session;
  if (!s.isSuperAdmin && s.customerScope === "NONE") {
    return fail("Forbidden: Your role does not allow customer contact access.", 403, "FORBIDDEN_SCOPE");
  }

  const customers = await listScopedCustomers(
    s.adminUserId,
    s.customerScope,
    s.enquiryScope,
    s.supportScope
  );

  if (exportCsv) {
    const header = ["ID", "Full Name", "Mobile", "Email", "City", "Source", "Status", "Registered"].join(",");
    const lines = customers.map((c) =>
      [
        escapeCsvCell(c.id),
        escapeCsvCell(c.fullName),
        escapeCsvCell(c.mobileNo),
        escapeCsvCell(c.emailId),
        escapeCsvCell(c.city),
        escapeCsvCell(c.source),
        escapeCsvCell(c.status),
        escapeCsvCell(c.registeredAt),
      ].join(",")
    );
    await writeAuditLog({
      actor: s.displayName,
      adminUserId: s.adminUserId,
      entityType: "Customer",
      entityId: "export-csv",
      action: "Exported Customers CSV",
      summary: `Exported ${customers.length} customer records.`,
    });
    return new NextResponse([header, ...lines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="chc-customers.csv"',
      },
    });
  }

  return ok({ customers });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) return fail("Cross-origin rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  const guard = await requireAdminPermission("customers.edit");
  if (!guard.ok) return guard.response;

  const s = guard.session;
  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  await ensureDatabaseReady();

  const scopeWhere = buildCustomerWhereScope(
    s.adminUserId,
    s.customerScope,
    s.enquiryScope,
    s.supportScope
  );
  const current = await prisma.customer.findFirst({ where: { id, ...scopeWhere } });
  if (!current) {
    return fail("Customer not found or outside your assigned scope.", 403, "FORBIDDEN_RECORD_SCOPE");
  }

  const nextStatus =
    body?.status === "Inactive" ? "Inactive" : body?.status === "Active" ? "Active" : current.status;
  const nextCity =
    typeof body?.city === "string" && body.city.trim() ? body.city.trim() : current.city;

  await prisma.customer.update({
    where: { id },
    data: { status: nextStatus, city: nextCity },
  });

  await writeAuditLog({
    actor: s.displayName,
    adminUserId: s.adminUserId,
    entityType: "Customer",
    entityId: id,
    action: "Updated Customer",
    summary: `Updated ${current.fullName} (status=${nextStatus}, city=${nextCity}).`,
  });

  const customers = await listScopedCustomers(
    s.adminUserId,
    s.customerScope,
    s.enquiryScope,
    s.supportScope
  );
  return ok({ customer: customers.find((c) => c.id === id), customers });
}
