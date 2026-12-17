import { NextRequest } from "next/server";
import { checkRateLimit, fail, getClientIp, ok } from "@/lib/auth";
import { ensureDatabaseReady, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { hashPasswordScrypt } from "@/lib/seed-v1";

export async function GET() {
  await ensureDatabaseReady();
  const count = await prisma.adminUser.count();
  return ok({ needsSetup: count === 0 });
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  if (!checkRateLimit(`admin-setup:${clientIp}`, 10, 60_000)) {
    return fail("Too many setup attempts. Wait before retrying.", 429, "RATE_LIMITED");
  }

  await ensureDatabaseReady();
  const existingCount = await prisma.adminUser.count();
  if (existingCount > 0) {
    return fail("Initial Super Admin is already configured.", 403, "SETUP_ALREADY_COMPLETED");
  }

  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (name.length < 2 || !email.includes("@") || password.length < 10) {
    return fail(
      "Full name, valid email, and strong password (minimum 10 characters) are required.",
      400,
      "INVALID_SETUP_INPUT"
    );
  }

  const admin = await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash: hashPasswordScrypt(password),
      role: "SUPER_ADMIN",
      active: true,
      mfaEnabled: false,
    },
  });

  await writeAuditLog({
    actor: admin.name,
    adminUserId: admin.id,
    entityType: "Staff",
    entityId: admin.id,
    action: "Initial Super Admin Setup",
    summary: `Initialized Super Admin account (${admin.email}).`,
    ipAddress: clientIp,
  });

  return ok({ configured: true, email: admin.email, role: admin.role });
}
