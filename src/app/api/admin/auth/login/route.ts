import { NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
  checkRateLimit,
  fail,
  ok,
} from "@/lib/auth";
import { verifyPasswordScrypt } from "@/lib/seed-v1";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`admin-login:${clientIp}`, 15, 60_000)) {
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

  if (!email || !password) {
    return fail("Email and password are required.", 400, "MISSING_CREDENTIALS");
  }

  const db = getDb();
  const staff = db.staffUsers.find(
    (u) => u.email.toLowerCase() === email && u.active
  );

  if (!staff || !verifyPasswordScrypt(password, staff.passwordHash)) {
    appendAuditLog(db, {
      actor: email || "Unknown",
      entityType: "Staff",
      entityId: "auth",
      action: "Failed Admin Login",
      summary: `Rejected login attempt for ${email}.`,
    });
    saveDb(db);
    return fail(
      "Invalid email or password for admin access.",
      401,
      "INVALID_ADMIN_CREDENTIALS"
    );
  }

  if (staff.mfaEnabled) {
    if (!staff.mfaCode || mfaCode !== staff.mfaCode) {
      return fail(
        "MFA verification code is required or invalid.",
        401,
        "MFA_REQUIRED"
      );
    }
  }

  const accessToken = generateId("adm_at");
  const visitId = generateId("adm_visit");
  const nowStr = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  staff.lastLoginAt = nowStr;

  db.sessions[accessToken] = {
    customerId: staff.id,
    visitId,
    mobileNo: "9999999999",
    role: "ADMIN",
    staffRole: staff.role,
    staffId: staff.id,
    displayName: staff.name,
    expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    createdAt: new Date().toISOString(),
  };

  appendAuditLog(db, {
    actor: staff.name,
    entityType: "Staff",
    entityId: staff.id,
    action: "Admin Sign In",
    summary: `Signed in as ${staff.role}.`,
  });
  saveDb(db);

  const res = ok({
    accessToken,
    role: "ADMIN",
    staffRole: staff.role,
    email: staff.email,
    displayName: staff.name,
  });

  res.cookies.set(ADMIN_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
  });

  return res;
}
