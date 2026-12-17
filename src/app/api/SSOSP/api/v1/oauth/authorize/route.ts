import { NextRequest } from "next/server";
import {
  checkRateLimit,
  createDbSession,
  fail,
  getClientIp,
  getCookieSecurityOptions,
  getCustomerSessionTtlMs,
  ok,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { generateSecureToken, sha256Hex } from "@/lib/crypto-mfa";
import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { ensureDatabaseReady } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;

  const clientIp = getClientIp(request);
  if (!checkRateLimit(`customer-auth:${clientIp}`, 15, 60_000)) {
    return fail("Too many verification attempts.", 429, "RATE_LIMITED");
  }

  const body = await request.json().catch(() => null);
  const visitorId = String(body?.visitorId ?? "");
  const otp = String(body?.otp ?? "").trim();

  await ensureDatabaseReady();
  const pending = await prisma.pendingOtp.findUnique({ where: { visitorId } });

  if (!pending) {
    return fail("OTP session expired or invalid. Please request a new OTP.", 401, "OTP_EXPIRED");
  }
  if (pending.expiresAt.getTime() <= Date.now()) {
    await prisma.pendingOtp.delete({ where: { id: pending.id } });
    return fail("OTP expired. Please request a new OTP.", 401, "OTP_EXPIRED");
  }
  if (pending.attemptCount >= 5) {
    await prisma.pendingOtp.delete({ where: { id: pending.id } });
    return fail("Maximum OTP attempts exceeded. Request a new OTP.", 429, "OTP_LOCKED");
  }

  if (sha256Hex(otp) !== pending.otpHash) {
    await prisma.pendingOtp.update({
      where: { id: pending.id },
      data: { attemptCount: { increment: 1 } },
    });
    return fail("Invalid verification OTP.", 401, "INVALID_OTP");
  }

  await prisma.pendingOtp.delete({ where: { id: pending.id } });

  const customer = await prisma.customer.upsert({
    where: { mobileNo: pending.mobileNo },
    create: {
      fullName: "Customer",
      mobileNo: pending.mobileNo,
      source: "Sign Up",
      status: "Active",
    },
    update: {},
  });

  const visitId = generateSecureToken("visit", 8);
  const ttlMs = getCustomerSessionTtlMs();
  const { rawToken } = await createDbSession({
    actorType: "CUSTOMER",
    customerId: customer.id,
    displayName: customer.fullName,
    visitId,
    ipAddress: clientIp,
    userAgent: request.headers.get("user-agent") ?? undefined,
    ttlMs,
  });

  const res = ok({
    customerId: customer.id,
    visitorId,
    visitId,
    mobileNo: customer.mobileNo,
    role: "USER",
    displayName: customer.fullName,
  });

  res.cookies.set(
    SESSION_COOKIE_NAME,
    rawToken,
    getCookieSecurityOptions(Math.floor(ttlMs / 1000), request)
  );

  return res;
}
