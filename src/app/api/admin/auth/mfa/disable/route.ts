import { NextRequest } from "next/server";
import {
  fail,
  getClientIp,
  ok,
  requireAdminFromCookies,
  revokeAllAdminSessions,
  validateCsrfOrigin,
} from "@/lib/auth";
import {
  decryptMfaSecret,
  normalizeRecoveryCode,
  sha256Hex,
  verifyTotpCode,
} from "@/lib/crypto-mfa";
import { writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import { verifyPasswordScrypt } from "@/lib/seed-v1";

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const clientIp = getClientIp(request);
  const body = await request.json().catch(() => null);
  const password = String(body?.password ?? "");
  const code = String(body?.code ?? "").trim();
  const recoveryCode = String(body?.recoveryCode ?? "").trim();

  const user = await prisma.adminUser.findUnique({
    where: { id: guard.session.adminUserId },
  });
  if (!user) {
    return fail("Admin user not found.", 404);
  }
  if (user.role === "SUPER_ADMIN") {
    return fail(
      "MFA is mandatory for Super Admin accounts and cannot be disabled.",
      403,
      "SUPER_ADMIN_MFA_MANDATORY"
    );
  }
  if (!verifyPasswordScrypt(password, user.passwordHash)) {
    return fail("Valid current password is required to disable MFA.", 401, "INVALID_PASSWORD");
  }

  if (user.mfaEnabled) {
    let verified = false;
    if (recoveryCode) {
      const hash = sha256Hex(normalizeRecoveryCode(recoveryCode));
      const match = await prisma.adminRecoveryCode.findFirst({
        where: { adminUserId: user.id, codeHash: hash, usedAt: null },
      });
      verified = Boolean(match);
    } else if (user.mfaSecretEncrypted) {
      const secret = decryptMfaSecret(user.mfaSecretEncrypted);
      const check = verifyTotpCode({
        secret,
        code,
        lastUsedStep: user.mfaLastUsedStep,
      });
      verified = check.valid;
    }

    if (!verified) {
      return fail(
        "Valid authenticator TOTP code or recovery code is required to disable MFA.",
        401,
        "INVALID_MFA_CODE"
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.adminRecoveryCode.deleteMany({ where: { adminUserId: user.id } });
    await tx.adminUser.update({
      where: { id: user.id },
      data: {
        mfaEnabled: false,
        mfaSecretEncrypted: null,
        mfaPendingSecretEncrypted: null,
        mfaLastUsedStep: null,
        mfaFailedAttempts: 0,
        mfaLockedUntil: null,
      },
    });
  });

  await revokeAllAdminSessions(user.id, guard.session.sessionId);

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: guard.session.adminUserId,
    action: "MFA Disabled",
    summary: "Disabled TOTP MFA and purged stored recovery codes.",
    ipAddress: clientIp,
  });

  return ok({ mfaEnabled: false });
}
