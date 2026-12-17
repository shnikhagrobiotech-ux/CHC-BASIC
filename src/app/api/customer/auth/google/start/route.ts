import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { generateSecureToken } from "@/lib/crypto-mfa";
import { getSiteUrl, isGoogleOAuthConfigured, validateEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

function toBase64UrlSha256(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("base64url");
}

export async function GET(request: NextRequest) {
  const siteUrl = getSiteUrl();
  const requestedRedirect = request.nextUrl.searchParams.get("redirect") || "/myaccount/dashboard";
  const safeRedirect = requestedRedirect.startsWith("/") ? requestedRedirect : "/myaccount/dashboard";

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      new URL(`/login?error=google_not_configured`, siteUrl)
    );
  }

  const env = validateEnv({ strict: false });
  const state = generateSecureToken("gstate", 24);
  const codeVerifier = generateSecureToken("pkce", 32);
  const codeChallenge = toBase64UrlSha256(codeVerifier);

  await prisma.oAuthState.create({
    data: {
      state,
      codeVerifier,
      redirectTo: safeRedirect,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  const callbackUrl = `${siteUrl}/api/customer/auth/google/callback`;
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.googleClientId);
  authUrl.searchParams.set("redirect_uri", callbackUrl);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authUrl);
}
