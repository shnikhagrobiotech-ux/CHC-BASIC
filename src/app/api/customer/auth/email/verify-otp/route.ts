import { NextRequest } from "next/server";
import {
  checkPersistentRateLimit,
  createDbSession,
  fail,
  getClientIp,
  getCookieSecurityOptions,
  getCustomerSessionTtlMs,
  ok,
  SESSION_COOKIE_NAME,
  validateCsrfOrigin,
} from "@/lib/auth";
import { generateSecureToken, verifyOtpHmac } from "@/lib/crypto-mfa";
import { ensureDatabaseReady, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }

  const clientIp = getClientIp(request);
  if (!(await checkPersistentRateLimit(`cust-email-verify:${clientIp}`, 20, 60_000))) {
    return fail("Too many verification attempts. Wait a minute.", 429, "RATE_LIMITED");
  }

  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const otp = String(body?.otp ?? "").trim();
  const fullName = String(body?.fullName ?? "").trim().slice(0, 100);
  const city = String(body?.city ?? "").trim().slice(0, 60);

  if (!email.includes("@") || !/^\d{6}$/.test(otp)) {
    return fail("Valid email address and 6-digit verification code are required.", 400, "INVALID_INPUT");
  }

  await ensureDatabaseReady();
  const now = new Date();
  const pending = await prisma.pendingOtp.findFirst({
    where: {
      email,
      channel: "email",
      usedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!pending || pending.expiresAt <= now) {
    return fail("Verification code expired or invalid. Request a new code.", 401, "OTP_EXPIRED");
  }

  if (pending.attemptCount >= 5) {
    await prisma.pendingOtp.update({
      where: { id: pending.id },
      data: { usedAt: now },
    });
    return fail("Maximum verification attempts exceeded. Request a new code.", 429, "OTP_LOCKED");
  }

  if (!verifyOtpHmac(otp, pending.otpHash, email)) {
    const nextAttempts = pending.attemptCount + 1;
    await prisma.pendingOtp.update({
      where: { id: pending.id },
      data: {
        attemptCount: nextAttempts,
        ...(nextAttempts >= 5 ? { usedAt: now } : {}),
      },
    });
    return fail("Invalid verification code.", 401, "INVALID_OTP");
  }

  // Single-use invalidation + Customer upsert/link
  const customer = await prisma.$transaction(async (tx) => {
    await tx.pendingOtp.update({
      where: { id: pending.id },
      data: { usedAt: now },
    });

    const existing = await tx.customer.findUnique({ where: { emailId: email } });
    if (existing) {
      return tx.customer.update({
        where: { id: existing.id },
        data: {
          emailVerified: true,
          ...(fullName && existing.fullName === "Customer" ? { fullName } : {}),
          ...(city ? { city } : {}),
          authProvider: existing.googleSub ? existing.authProvider : "email_otp",
        },
      });
    }

    return tx.customer.create({
      data: {
        fullName: fullName || email.split("@")[0] || "Customer",
        emailId: email,
        emailVerified: true,
        city: city || "Gurugram",
        authProvider: "email_otp",
        source: "Email OTP",
        status: "Active",
      },
    });
  });

  const ttlMs = getCustomerSessionTtlMs();
  const visitId = generateSecureToken("visit", 8);
  const { rawToken } = await createDbSession({
    actorType: "CUSTOMER",
    customerId: customer.id,
    displayName: customer.fullName,
    visitId,
    ipAddress: clientIp,
    userAgent: request.headers.get("user-agent") ?? undefined,
    ttlMs,
  });

  await writeAuditLog({
    actor: customer.emailId ?? customer.fullName,
    entityType: "Customer",
    entityId: customer.id,
    action: "Customer Email Sign In",
    summary: `Verified email OTP sign-in for ${customer.emailId}.`,
    ipAddress: clientIp,
  });

  const res = ok({
    customerId: customer.id,
    emailId: customer.emailId,
    emailVerified: customer.emailVerified,
    displayName: customer.fullName,
    role: "USER",
  });

  res.cookies.set(
    SESSION_COOKIE_NAME,
    rawToken,
    getCookieSecurityOptions(Math.floor(ttlMs / 1000), request)
  );

  return res;
}
