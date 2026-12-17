import { NextRequest } from "next/server";
import { checkRateLimit, fail, getClientIp, ok } from "@/lib/auth";
import { generateOtpDigits, generateSecureToken, sha256Hex } from "@/lib/crypto-mfa";
import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { ensureDatabaseReady } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;

  const clientIp = getClientIp(request);
  if (!checkRateLimit(`customer-otp:${clientIp}`, 10, 60_000)) {
    return fail("Too many OTP requests. Please wait.", 429, "RATE_LIMITED");
  }

  const body = await request.json().catch(() => null);
  const mobileNo = String(body?.mobileNo ?? "").replace(/\D/g, "");
  if (mobileNo.length !== 10) {
    return fail("Please enter a valid 10-digit mobile number.", 400, "INVALID_MOBILE");
  }

  await ensureDatabaseReady();
  const visitorId = generateSecureToken("vis", 12);
  const otp = generateOtpDigits(6);
  const otpHash = sha256Hex(otp);

  await prisma.pendingOtp.create({
    data: {
      visitorId,
      mobileNo,
      otpHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  });

  // Never return OTP codes in production responses
  return ok({
    visitorId,
    mobileNo,
    ...(process.env.NODE_ENV !== "production" ? { otpPreview: otp } : {}),
    message: "Development OTP generated.",
  });
}
