import { NextRequest } from "next/server";
import {
  checkPersistentRateLimit,
  fail,
  getClientIp,
  ok,
  requireAdminFromCookies,
  validateCsrfOrigin,
} from "@/lib/auth";
import {
  buildTotpUri,
  encryptMfaSecret,
  generateQrDataUrl,
  generateTotpSecret,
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
  if (!(await checkPersistentRateLimit(`admin-mfa-enroll:${guard.session.adminUserId}`, 10, 60_000))) {
    return fail("Too many enrollment requests. Please wait.", 429, "RATE_LIMITED");
  }

  const secret = generateTotpSecret();
  const encrypted = encryptMfaSecret(secret);
  const otpauthUri = buildTotpUri({
    secret,
    email: guard.session.email,
    issuer: "Credit Help Center",
  });
  const qrDataUrl = await generateQrDataUrl(otpauthUri);

  await prisma.adminUser.update({
    where: { id: guard.session.adminUserId },
    data: { mfaPendingSecretEncrypted: encrypted },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Staff",
    entityId: guard.session.adminUserId,
    action: "MFA Enrollment Started",
    summary: "Generated encrypted TOTP enrollment secret & QR code.",
    ipAddress: clientIp,
  });

  return ok({
    qrDataUrl,
    manualSecret: secret,
    otpauthUri,
  });
}
