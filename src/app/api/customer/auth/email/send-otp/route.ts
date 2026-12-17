import { NextRequest } from "next/server";
import {
  checkPersistentRateLimit,
  fail,
  getClientIp,
  ok,
  validateCsrfOrigin,
} from "@/lib/auth";
import { generateOtpDigits, generateSecureToken, hmacOtpHex } from "@/lib/crypto-mfa";
import { ensureDatabaseReady } from "@/lib/db-store";
import { sendOtpEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }

  const clientIp = getClientIp(request);
  if (!(await checkPersistentRateLimit(`cust-email-otp-ip:${clientIp}`, 12, 60_000))) {
    return fail("Too many verification requests. Please wait a minute.", 429, "RATE_LIMITED");
  }

  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 160) {
    return fail("Please enter a valid email address.", 400, "INVALID_EMAIL");
  }

  if (!(await checkPersistentRateLimit(`cust-email-otp-addr:${email}`, 5, 10 * 60_000))) {
    return fail(
      "Too many verification codes requested for this email. Please wait before retrying.",
      429,
      "RATE_LIMITED"
    );
  }

  await ensureDatabaseReady();
  const now = new Date();

  // Enforce 60-second resend cooldown on the most recent unused OTP for this email
  const latestActive = await prisma.pendingOtp.findFirst({
    where: {
      email,
      channel: "email",
      usedAt: null,
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
  });

  if (latestActive && latestActive.resendAvailableAt > now) {
    const waitSec = Math.ceil((latestActive.resendAvailableAt.getTime() - now.getTime()) / 1000);
    return fail(
      `Please wait ${waitSec} seconds before requesting a new code.`,
      429,
      "RESEND_COOLDOWN"
    );
  }

  const otp = generateOtpDigits(6);
  const otpHash = hmacOtpHex(otp, email);
  const visitorId = generateSecureToken("eotp", 12);
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
  const resendAvailableAt = new Date(now.getTime() + 60 * 1000);

  // Invalidate any previous unused OTPs for this email atomically
  await prisma.$transaction(async (tx) => {
    await tx.pendingOtp.updateMany({
      where: { email, channel: "email", usedAt: null },
      data: { usedAt: now },
    });

    await tx.pendingOtp.create({
      data: {
        visitorId,
        channel: "email",
        email,
        otpHash,
        attemptCount: 0,
        resendAvailableAt,
        expiresAt,
      },
    });
  });

  try {
    await sendOtpEmail({ to: email, otp });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : "Unable to send verification email.",
      503,
      "EMAIL_DELIVERY_UNAVAILABLE"
    );
  }

  // Generic response prevents account enumeration
  return ok({
    sent: true,
    cooldownSeconds: 60,
    expiresInSeconds: 300,
    message: "If the email address is valid, a 6-digit verification code has been sent.",
  });
}
