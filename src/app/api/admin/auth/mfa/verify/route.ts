import { NextRequest } from "next/server";
import {
  checkPersistentRateLimit,
  fail,
  getClientIp,
  ok,
  requireAdminFromCookies,
  revokeAllAdminSessions,
  validateCsrfOrigin,
} from "@/lib/auth";
import {
  decryptMfaSecret,
  generateRecoveryCodes,
  verifyTotpCode,
} from "@/lib/crypto-mfa";
import { writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }
  const guard = await requireAdminFromCookies(undefined, { allowWithoutMfa: true });
  if (!guard.ok) return guard.response;

  const clientIp = getClientIp(request);
  if (!(await checkPersistentRateLimit(`admin-mfa-verify:${guard.session.adminUserId}`, 10, 60_000))) {
    return fail("Too many MFA verification attempts. Wait before retrying.", 429, "RATE_LIMITED");
  }

  const body = await request.json().catch(() => null);
  const code = String(body?.code ?? "").trim();
  if (!/^\d{6}$/.test(code)) {
    return fail("Please enter a valid 6-digit authenticator code.", 400, "INVALID_TOTP_FORMAT");
  }

  const user = await prisma.adminUser.findUnique({
    where: { id: guard.session.adminUserId },
  });
  if (!user || !user.mfaPendingSecretEncrypted) {
    return fail("No active MFA enrollment found. Start enrollment first.", 400, "NO_PENDING_MFA");
  }

  const pendingSecret = decryptMfaSecret(user.mfaPendingSecretEncrypted);
  const verification = verifyTotpCode({
    secret: pendingSecret,
    code,
    lastUsedStep: null,
  });

  if (!verification.valid || verification.step === undefined) {
    await revokeAllAdminSessions(user.id, guard.session.sessionId);

  await writeAuditLog({
      actor: guard.session.displayName,
      adminUserId: guard.session.adminUserId,
      entityType: "Staff",
      entityId: guard.session.adminUserId,
      action: "Failed MFA Activation",
      summary: "Rejected invalid TOTP code during MFA enrollment confirmation.",
      ipAddress: clientIp,
    });
    return fail("Invalid authenticator verification code.", 401, "INVALID_MFA_CODE");
  }

  const { plaintextCodes, codeHashes } = generateRecoveryCodes(8);

  await prisma.$transaction(async (tx) => {
    await tx.adminRecoveryCode.deleteMany({
      where: { adminUserId: user.id },
    });
    for (const codeHash of codeHashes) {
      await tx.adminRecoveryCode.create({
        data: {
          adminUserId: user.id,
          codeHash,
        },
      });
    }
    await tx.adminUser.update({
      where: { id: user.id },
      data: {
        mfaEnabled: true,
        mfaSecretEncrypted: user.mfaPendingSecretEncrypted,
        mfaPendingSecretEncrypted: null,
        mfaLastUsedStep: verification.step,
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
    action: "MFA Enabled",
    summary: "Activated authenticator TOTP MFA and generated 8 recovery codes.",
    ipAddress: clientIp,
  });

  return ok({
    mfaEnabled: true,
    recoveryCodes: plaintextCodes,
  });
}
