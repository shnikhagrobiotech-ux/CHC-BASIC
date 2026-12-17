import { NextRequest, NextResponse } from "next/server";
import {
  createDbSession,
  getClientIp,
  getCookieSecurityOptions,
  getCustomerSessionTtlMs,
  sanitizeRedirectPath,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { generateSecureToken } from "@/lib/crypto-mfa";
import { writeAuditLog } from "@/lib/db-store";
import { getSiteUrl, isGoogleOAuthConfigured, validateEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl();
  const code = request.nextUrl.searchParams.get("code") || "";
  const state = request.nextUrl.searchParams.get("state") || "";
  const oauthError = request.nextUrl.searchParams.get("error");

  if (oauthError || !code || !state || !isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_oauth_failed", siteUrl));
  }

  const now = new Date();
  const stateRow = await prisma.oAuthState.findUnique({ where: { state } });
  if (!stateRow || stateRow.usedAt || stateRow.expiresAt <= now) {
    return NextResponse.redirect(new URL("/login?error=oauth_state_invalid", siteUrl));
  }

  await prisma.oAuthState.update({
    where: { id: stateRow.id },
    data: { usedAt: now },
  });

  const env = validateEnv({ strict: false });
  const callbackUrl = `${siteUrl}/api/customer/auth/google/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      code,
      code_verifier: stateRow.codeVerifier,
      grant_type: "authorization_code",
      redirect_uri: callbackUrl,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/login?error=google_token_exchange_failed", siteUrl));
  }

  const tokenJson = (await tokenRes.json().catch(() => null)) as {
    access_token?: string;
  } | null;

  if (!tokenJson?.access_token) {
    return NextResponse.redirect(new URL("/login?error=google_token_missing", siteUrl));
  }

  const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!userRes.ok) {
    return NextResponse.redirect(new URL("/login?error=google_userinfo_failed", siteUrl));
  }

  const profile = (await userRes.json().catch(() => null)) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  } | null;

  const email = profile?.email?.trim().toLowerCase();
  if (!profile?.sub || !email || profile.email_verified !== true) {
    return NextResponse.redirect(new URL("/login?error=google_email_unverified", siteUrl));
  }

  // Link by googleSub OR verified emailId without creating duplicate accounts
  const customer = await prisma.$transaction(async (tx) => {
    const bySub = await tx.customer.findUnique({ where: { googleSub: profile.sub } });
    if (bySub) {
      return tx.customer.update({
        where: { id: bySub.id },
        data: {
          emailId: email,
          emailVerified: true,
          avatarUrl: profile.picture ?? bySub.avatarUrl,
          authProvider: "google",
        },
      });
    }

    const byEmail = await tx.customer.findUnique({ where: { emailId: email } });
    if (byEmail) {
      return tx.customer.update({
        where: { id: byEmail.id },
        data: {
          googleSub: profile.sub,
          emailVerified: true,
          fullName:
            byEmail.fullName === "Customer" && profile.name ? profile.name : byEmail.fullName,
          avatarUrl: profile.picture ?? byEmail.avatarUrl,
          authProvider: "google",
        },
      });
    }

    return tx.customer.create({
      data: {
        fullName: profile.name?.trim() || email.split("@")[0] || "Customer",
        emailId: email,
        emailVerified: true,
        googleSub: profile.sub,
        avatarUrl: profile.picture ?? "",
        authProvider: "google",
        source: "Google OAuth",
        status: "Active",
      },
    });
  });

  const clientIp = getClientIp(request);
  const ttlMs = getCustomerSessionTtlMs();
  const { rawToken } = await createDbSession({
    actorType: "CUSTOMER",
    customerId: customer.id,
    displayName: customer.fullName,
    visitId: generateSecureToken("visit", 8),
    ipAddress: clientIp,
    userAgent: request.headers.get("user-agent") ?? undefined,
    ttlMs,
  });

  await writeAuditLog({
    actor: customer.emailId ?? customer.fullName,
    entityType: "Customer",
    entityId: customer.id,
    action: "Customer Google Sign In",
    summary: `Authenticated via Google OAuth (${customer.emailId}).`,
    ipAddress: clientIp,
  });

  const safeTarget = sanitizeRedirectPath(stateRow.redirectTo, "/myaccount/dashboard");
  const res = NextResponse.redirect(new URL(safeTarget, siteUrl));
  res.cookies.set(
    SESSION_COOKIE_NAME,
    rawToken,
    getCookieSecurityOptions(Math.floor(ttlMs / 1000), request)
  );
  return res;
}
