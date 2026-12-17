import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { generateSecureToken, sha256Hex } from "./crypto-mfa";
import { ensureDatabaseReady, writeAuditLog } from "./db-store";
import { getSiteUrl, isDemoModeEnabled, validateEnv } from "./env";
import { prisma } from "./prisma";
import type { StaffRole } from "./types";

export const SESSION_COOKIE_NAME = "pb_glss_session";
export const ADMIN_COOKIE_NAME = "pb_admin_session";

declare global {
  var __chcRateBuckets: Map<string, number[]> | undefined;
}

export function getAdminSessionTtlMs(): number {
  return validateEnv({ strict: false }).adminSessionTtlMs;
}

export function getCustomerSessionTtlMs(): number {
  return validateEnv({ strict: false }).customerSessionTtlMs;
}

export function getClientIp(request?: NextRequest): string {
  if (!request) return "local";
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local"
  );
}

export function getCookieSecurityOptions(
  maxAgeSeconds: number,
  request?: NextRequest
) {
  const siteUrl = getSiteUrl();
  const forwardedProto = request?.headers.get("x-forwarded-proto");
  const requestProtocol = request?.nextUrl?.protocol;
  const isHttps =
    forwardedProto === "https" ||
    requestProtocol === "https:" ||
    (process.env.NODE_ENV === "production" && siteUrl.startsWith("https://"));

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
    secure: isHttps,
  };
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

export function resetRateLimitsForTest(): void {
  globalThis.__chcRateBuckets?.clear();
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

export async function createDbSession(params: {
  actorType: "ADMIN" | "CUSTOMER";
  adminUserId?: string;
  customerId?: string;
  staffRole?: StaffRole;
  displayName: string;
  visitId?: string;
  ipAddress?: string;
  userAgent?: string;
  ttlMs: number;
}) {
  await ensureDatabaseReady();
  const rawToken = generateSecureToken(
    params.actorType === "ADMIN" ? "chc_adm" : "chc_usr",
    32
  );
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + params.ttlMs);

  const session = await prisma.session.create({
    data: {
      tokenHash,
      actorType: params.actorType,
      adminUserId: params.adminUserId ?? null,
      customerId: params.customerId ?? null,
      staffRole: params.staffRole ?? null,
      displayName: params.displayName,
      visitId: params.visitId ?? null,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
      expiresAt,
    },
  });

  return { rawToken, session };
}

export async function revokeSessionByToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = sha256Hex(rawToken);
  await prisma.session.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllAdminSessions(adminUserId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { adminUserId, actorType: "ADMIN", revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getSessionFromCookies() {
  if (!isDemoModeEnabled()) {
    return null;
  }
  await ensureDatabaseReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = sha256Hex(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { customer: true },
  });

  if (!session || session.actorType !== "CUSTOMER" || session.revokedAt) {
    return null;
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return null;
  }
  if (!session.customer || session.customer.status !== "Active") {
    return null;
  }

  return {
    token,
    sessionId: session.id,
    customerId: session.customer.id,
    visitId: session.visitId ?? "",
    mobileNo: session.customer.mobileNo,
    displayName: session.customer.fullName,
    role: "USER" as const,
  };
}

export async function getAdminSessionFromCookies() {
  await ensureDatabaseReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = sha256Hex(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { adminUser: true },
  });

  if (!session || session.actorType !== "ADMIN" || session.revokedAt) {
    return null;
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return null;
  }
  if (!session.adminUser || !session.adminUser.active) {
    return null;
  }

  return {
    token,
    sessionId: session.id,
    adminUserId: session.adminUser.id,
    staffId: session.adminUser.id,
    customerId: session.adminUser.id,
    email: session.adminUser.email,
    displayName: session.adminUser.name,
    role: "ADMIN" as const,
    staffRole: session.adminUser.role as StaffRole,
    mfaEnabled: session.adminUser.mfaEnabled,
    mobileNo: "",
    createdAt: session.createdAt.toISOString(),
  };
}

export async function requireAdminFromCookies(requiredStaffRole?: StaffRole) {
  const adminSession = await getAdminSessionFromCookies();
  if (adminSession) {
    if (
      requiredStaffRole === "SUPER_ADMIN" &&
      adminSession.staffRole !== "SUPER_ADMIN"
    ) {
      await writeAuditLog({
        actor: adminSession.email,
        adminUserId: adminSession.adminUserId,
        entityType: "Staff",
        entityId: "rbac",
        action: "Blocked Restricted Action",
        summary: `Blocked ${adminSession.staffRole} user from SUPER_ADMIN action.`,
      }).catch(() => {});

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
