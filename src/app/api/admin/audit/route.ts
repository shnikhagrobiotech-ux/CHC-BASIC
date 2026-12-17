import { NextRequest } from "next/server";
import { ok, requireAdminFromCookies } from "@/lib/auth";
import { readAuditLogsFromDb } from "@/lib/db-store";

export async function GET(request: NextRequest) {
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? 200);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 500) : 200;
  const auditLogs = await readAuditLogsFromDb(limit);
  return ok({ auditLogs });
}
