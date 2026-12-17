import { NextRequest, NextResponse } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { ensureDatabaseReady, readCustomersFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { escapeCsvCell } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  const exportCsv = request.nextUrl.searchParams.get("export") === "csv";
  // Unrestricted customer data export is reserved strictly for SUPER_ADMIN
  const guard = await requireAdminFromCookies(exportCsv ? "SUPER_ADMIN" : undefined);
  if (!guard.ok) return guard.response;

  const customers = await readCustomersFromDb();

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
      actor: guard.session.displayName,
      adminUserId: guard.session.adminUserId,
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
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  await ensureDatabaseReady();
  const current = await prisma.customer.findUnique({ where: { id } });
  if (!current) {
    return fail("Customer not found.", 404);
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
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Customer",
    entityId: current.id,
    action: "Updated Customer",
    summary: `${current.fullName}: status ${nextStatus}, city ${nextCity}.`,
  });

  const customers = await readCustomersFromDb();
  const mapped = customers.find((c) => c.id === id);
  return ok({ customer: mapped, customers });
}
