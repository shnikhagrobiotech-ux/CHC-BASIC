import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb, saveDb } from "./store";
import type { StaffRole } from "./types";

export const SESSION_COOKIE_NAME = "pb_glss_session";
export const ADMIN_COOKIE_NAME = "pb_admin_session";
export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
export const USER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

declare global {
  var __chcRateBuckets: Map<string, number[]> | undefined;
}

/**
 * In-memory sliding window rate limiter for auth & public form endpoints.
 */
export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  if (!globalThis.__chcRateBuckets) {
    globalThis.__chcRateBuckets = new Map();
  }
  const now = Date.now();
  const timestamps = (globalThis.__chcRateBuckets.get(key) ?? []).filter(
    (ts) => now - ts < windowMs
  );
  if (timestamps.length >= maxRequests) {
    globalThis.__chcRateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  globalThis.__chcRateBuckets.set(key, timestamps);
  return true;
}

export function ok<T>(response: T, status = 200) {
  return NextResponse.json(
    {
      status: true,
      statusCode: "success",
      statusMessage: "Success",
      response,
    },
    { status }
  );
}

export function fail(message: string, status = 400, errorCode = "invalidRequest") {
  return NextResponse.json(
    {
      status: false,
      statusCode: errorCode,
      statusMessage: message,
      response: null,
    },
    { status }
  );
}

export async function getSessionFromCookies() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const db = getDb();
  const session = db.sessions[token];
  if (!session) return null;
  if (session.expiresAt && Date.now() > session.expiresAt) {
    delete db.sessions[token];
    saveDb(db);
    return null;
  }
  return {
    token,
    ...session,
    role: session.role ?? ("USER" as const),
  };
}

export async function getAdminSessionFromCookies() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const db = getDb();
  const session = db.sessions[token];
  if (!session || session.role !== "ADMIN") return null;
  if (session.expiresAt && Date.now() > session.expiresAt) {
    delete db.sessions[token];
    saveDb(db);
    return null;
  }
  return {
    token,
    ...session,
    staffRole: session.staffRole ?? ("SUPER_ADMIN" as StaffRole),
  };
}

export async function requireAdminFromCookies(requiredStaffRole?: StaffRole) {
  const adminSession = await getAdminSessionFromCookies();
  if (adminSession) {
    if (
      requiredStaffRole === "SUPER_ADMIN" &&
      adminSession.staffRole !== "SUPER_ADMIN"
    ) {
      return {
        ok: false as const,
        response: fail(
          "Forbidden: Super Admin permission required for this operation.",
          403,
          "FORBIDDEN_STAFF_ROLE"
        ),
      };
    }
    return { ok: true as const, session: adminSession };
  }
  const customerSession = await getSessionFromCookies();
  if (customerSession) {
    return {
      ok: false as const,
      response: fail("Forbidden: Admin role required", 403, "FORBIDDEN_ROLE"),
    };
  }
  return {
    ok: false as const,
    response: fail("Authentication required", 401, "passAuthenticationException"),
  };
}
