import { NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkPersistentRateLimit,
  createDbSession,
  fail,
  getAdminSessionTtlMs,
  getClientIp,
  getCookieSecurityOptions,
  ok,
  validateCsrfOrigin,
} from "@/lib/auth";
import {
  decryptMfaSecret,
  normalizeRecoveryCode,
  sha256Hex,
  verifyTotpCode,
} from "@/lib/crypto-mfa";
import { ensureDatabaseReady, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { verifyPasswordScrypt } from "@/lib/seed-v1";
import type { StaffRole } from "@/lib/types";

const MAX_FAILED_LOGINS = 5;
const MAX_MFA_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }
  const clientIp = getClientIp(request);
  if (!(await checkPersistentRateLimit(`admin-login:${clientIp}`, 15, 60_000))) {
    return fail(
      "Too many sign-in attempts. Please wait a minute before trying again.",
      429,
      "RATE_LIMITED"
    );
  }

  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const mfaCode = String(body?.mfaCode ?? "").trim();
  const recoveryCode = String(body?.recoveryCode ?? "").trim();

  if (!email || !password) {
    return fail("Email and password are required.", 400, "MISSING_CREDENTIALS");
  }

  await ensureDatabaseReady();
  const staff = await prisma.adminUser.findUnique({ where: { email } });

  if (!staff || !staff.active) {
    await writeAuditLog({
      actor: email || "Unknown",
      entityType: "Staff",
      entityId: "auth",
      action: "Failed Admin Login",
      summary: `Rejected login attempt for unknown or inactive account (${email}).`,
      ipAddress: clientIp,
    });
    return fail("Invalid email or password for admin access.", 401, "INVALID_ADMIN_CREDENTIALS");
  }

  if (staff.lockedUntil && staff.lockedUntil.getTime() > Date.now()) {
    return fail(
      "Account temporarily locked due to repeated failed attempts. Try again later.",
      429,
      "ACCOUNT_LOCKED"
    );
  }

  if (!verifyPasswordScrypt(password, staff.passwordHash)) {
    const nextFailed = staff.failedLoginAttempts + 1;
    const lockedUntil =
      nextFailed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCKOUT_MS) : null;

    await prisma.adminUser.update({
      where: { id: staff.id },
      data: {
        failedLoginAttempts: nextFailed,
        lockedUntil,
      },
    });
    await writeAuditLog({
      actor: staff.email,
      adminUserId: staff.id,
      entityType: "Staff",
      entityId: staff.id,
      action: "Failed Admin Login",
      summary: `Invalid password attempt (${nextFailed}/${MAX_FAILED_LOGINS}).`,
      ipAddress: clientIp,
    });
    return fail("Invalid email or password for admin access.", 401, "INVALID_ADMIN_CREDENTIALS");
  }

  let matchedStep: number | undefined;
  let usedRecoveryCodeId: string | undefined;

  if (staff.mfaEnabled) {
    if (staff.mfaLockedUntil && staff.mfaLockedUntil.getTime() > Date.now()) {
      return fail(
        "MFA temporarily locked due to repeated failed verification attempts.",
        429,
        "MFA_LOCKED"
      );
    }

    if (!mfaCode && !recoveryCode) {
      return fail(
        "Authenticator TOTP code or recovery code is required.",
        401,
        "MFA_REQUIRED"
      );
    }

    if (recoveryCode) {
      const normalized = normalizeRecoveryCode(recoveryCode);
      const codeHash = sha256Hex(normalized);
      const record = await prisma.adminRecoveryCode.findFirst({
        where: {
          adminUserId: staff.id,
          codeHash,
          usedAt: null,
        },
      });
      if (!record) {
        const nextMfaFails = staff.mfaFailedAttempts + 1;
        await prisma.adminUser.update({
          where: { id: staff.id },
          data: {
            mfaFailedAttempts: nextMfaFails,
            mfaLockedUntil:
              nextMfaFails >= MAX_MFA_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null,
          },
        });
        await writeAuditLog({
          actor: staff.email,
          adminUserId: staff.id,
          entityType: "Staff",
          entityId: staff.id,
          action: "Failed MFA Recovery",
          summary: `Invalid recovery code submitted (${nextMfaFails}/${MAX_MFA_ATTEMPTS}).`,
          ipAddress: clientIp,
        });
        return fail("Invalid recovery code.", 401, "INVALID_MFA_CODE");
      }
      usedRecoveryCodeId = record.id;
    } else {
      if (!staff.mfaSecretEncrypted) {
        return fail("MFA secret unavailable. Contact Super Admin.", 500, "MFA_MISCONFIGURED");
      }
      const secret = decryptMfaSecret(staff.mfaSecretEncrypted);
      const check = verifyTotpCode({
        secret,
        code: mfaCode,
        lastUsedStep: staff.mfaLastUsedStep,
      });

      if (!check.valid || check.step === undefined) {
        const nextMfaFails = staff.mfaFailedAttempts + 1;
        await prisma.adminUser.update({
          where: { id: staff.id },
          data: {
            mfaFailedAttempts: nextMfaFails,
            mfaLockedUntil:
              nextMfaFails >= MAX_MFA_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null,
          },
        });
        await writeAuditLog({
          actor: staff.email,
          adminUserId: staff.id,
          entityType: "Staff",
          entityId: staff.id,
          action: check.replayed ? "MFA Replay Blocked" : "Failed MFA Code",
          summary: check.replayed
            ? "Blocked replayed authenticator TOTP code."
            : `Rejected invalid authenticator TOTP code (${nextMfaFails}/${MAX_MFA_ATTEMPTS}).`,
          ipAddress: clientIp,
        });
        return fail(
          check.replayed
            ? "This TOTP code was already used. Wait for the next 30-second code."
            : "Invalid authenticator MFA code.",
          401,
          check.replayed ? "MFA_REPLAY_BLOCKED" : "INVALID_MFA_CODE"
        );
      }
      matchedStep = check.step;
    }
  }

  // Finalize login inside transaction (update counters, replay step, recovery code consumption)
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    if (usedRecoveryCodeId) {
      await tx.adminRecoveryCode.update({
        where: { id: usedRecoveryCodeId },
        data: { usedAt: now },
      });
    }
    await tx.adminUser.update({
      where: { id: staff.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        mfaFailedAttempts: 0,
        mfaLockedUntil: null,
        ...(matchedStep !== undefined ? { mfaLastUsedStep: matchedStep } : {}),
        lastLoginAt: now,
      },
    });
  });

  const ttlMs = getAdminSessionTtlMs();
  const { rawToken } = await createDbSession({
    actorType: "ADMIN",
    adminUserId: staff.id,
    staffRole: staff.role as StaffRole,
    displayName: staff.name,
    ipAddress: clientIp,
    userAgent: request.headers.get("user-agent") ?? undefined,
    ttlMs,
  });

  await writeAuditLog({
    actor: staff.name,
    adminUserId: staff.id,
    entityType: "Staff",
    entityId: staff.id,
    action: usedRecoveryCodeId ? "Admin Sign In (Recovery Code)" : "Admin Sign In",
    summary: `Signed in as ${staff.role}${staff.mfaEnabled ? " with MFA" : ""}.`,
    ipAddress: clientIp,
  });

  const res = ok({
    role: "ADMIN",
    staffRole: staff.role,
    email: staff.email,
    displayName: staff.name,
    mfaEnabled: staff.mfaEnabled,
  });

  res.cookies.set(
    ADMIN_COOKIE_NAME,
    rawToken,
    getCookieSecurityOptions(Math.floor(ttlMs / 1000), request)
  );

  return res;
}
