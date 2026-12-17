import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/auth";
import { generateId, getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const mobileNo = String(body?.mobileNo ?? "").replace(/\D/g, "");
  if (mobileNo.length !== 10) {
    return fail("Please enter a valid 10-digit mobile number.", 400, "INVALID_MOBILE");
  }

  const db = getDb();
  const visitorId = generateId("vis");
  const otp = "1234";
  db.pendingOtps[visitorId] = {
    otp,
    mobileNo,
    role: "USER",
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  saveDb(db);

  return ok({
    visitorId,
    mobileNo,
    otpPreview: otp,
    message: "Simulated OTP generated for local demo login.",
  });
}
