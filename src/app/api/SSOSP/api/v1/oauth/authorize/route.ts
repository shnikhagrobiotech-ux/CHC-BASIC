import { NextRequest } from "next/server";
import { fail, ok, SESSION_COOKIE_NAME } from "@/lib/auth";
import { generateId, getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const visitorId = String(body?.visitorId ?? "");
  const otp = String(body?.otp ?? "").trim();

  const db = getDb();
  const pending = db.pendingOtps[visitorId];

  if (!pending) {
    return fail("OTP session expired or invalid. Please request a new OTP.", 401, "OTP_EXPIRED");
  }
  if (Date.now() > pending.expiresAt) {
    delete db.pendingOtps[visitorId];
    saveDb(db);
    return fail("OTP expired. Please request a new OTP.", 401, "OTP_EXPIRED");
  }
  if (otp !== pending.otp) {
    return fail("Invalid OTP. For demo mode, enter 1234.", 401, "INVALID_OTP");
  }

  delete db.pendingOtps[visitorId];
  db.customer.mobileNo = pending.mobileNo;
  const accessToken = generateId("pb_at");
  const visitId = generateId("visit");
  db.customer.visitId = visitId;
  db.customer.visitorId = visitorId;
  const displayName = `${db.customer.firstName} ${db.customer.lastName}`;
  db.sessions[accessToken] = {
    customerId: db.customer.customerId,
    visitId,
    mobileNo: pending.mobileNo,
    role: "USER",
    displayName,
    createdAt: new Date().toISOString(),
  };
  saveDb(db);

  const res = ok({
    accessToken,
    customerId: db.customer.customerId,
    visitorId,
    visitId,
    mobileNo: pending.mobileNo,
    role: "USER",
    displayName,
    user: db.customer,
  });

  res.cookies.set(SESSION_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
