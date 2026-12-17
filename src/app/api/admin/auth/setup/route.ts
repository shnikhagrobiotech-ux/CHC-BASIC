import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { checkRateLimit, fail, getClientIp, ok } from "@/lib/auth";
import { ensureDatabaseReady, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { ensureRbacSeeded } from "@/lib/rbac";
import { hashPasswordScrypt } from "@/lib/seed-v1";

function verifySetupToken(provided: string): boolean {
  const expected = process.env.ADMIN_SETUP_TOKEN?.trim() || "";
  if (expected.length < 24 || !provided) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET() {
  await ensureDatabaseReady();
  const count = await prisma.adminUser.count();
  const tokenConfigured = (process.env.ADMIN_SETUP_TOKEN?.trim().length ?? 0) >= 24;
  return ok({ needsSetup: count === 0, tokenConfigured });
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
  const setupToken = String(
    body?.setupToken ?? request.headers.get("x-admin-setup-token") ?? ""
  ).trim();
  if (!verifySetupToken(setupToken)) {
    return fail(
      "Valid ADMIN_SETUP_TOKEN is required to initialize the first Super Admin.",
      403,
      "INVALID_SETUP_TOKEN"
    );
  }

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

  await ensureRbacSeeded();
  const superRole = await prisma.role.findUnique({ where: { code: "SUPER_ADMIN" } });
  if (superRole) {
    await prisma.adminUserRole.upsert({
      where: {
        adminUserId_roleId: {
          adminUserId: admin.id,
          roleId: superRole.id,
        },
      },
      update: {},
      create: {
        adminUserId: admin.id,
        roleId: superRole.id,
        assignedBy: "Initial Setup",
      },
    });
  }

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
