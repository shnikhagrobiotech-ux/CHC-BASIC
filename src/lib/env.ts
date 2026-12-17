const LOCAL_DEV_FALLBACK_URL = "http://localhost:3010";

export interface ValidatedEnv {
  nodeEnv: string;
  databaseUrl: string;
  siteUrl: string;
  authSecret: string;
  mfaEncryptionKey: string;
  otpHashSecret: string;
  emailFrom: string;
  resendApiKey: string;
  googleClientId: string;
  googleClientSecret: string;
  adminSessionTtlMs: number;
  customerSessionTtlMs: number;
  demoModeEnabled: boolean;
}

function isNextBuildPhase(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return LOCAL_DEV_FALLBACK_URL;
  try {
    return new URL(raw).toString().replace(/\/$/, "");
  } catch {
    return LOCAL_DEV_FALLBACK_URL;
  }
}

export function isDemoModeEnabled(): boolean {
  return process.env.CHC_ENABLE_DEMO_MODE === "true";
}

export function isStagingMode(): boolean {
  return (
    process.env.CHC_STAGING_MODE === "true" ||
    process.env.VERCEL_ENV === "preview"
  );
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export function validateEnv(options: { strict?: boolean } = {}): ValidatedEnv {
  const nodeEnv = process.env.NODE_ENV || "development";
  const enforceStrict =
    options.strict ?? (nodeEnv === "production" && !isNextBuildPhase());

  const errors: string[] = [];

  const databaseUrl = process.env.DATABASE_URL?.trim() || "";
  if (!databaseUrl && enforceStrict) {
    errors.push("DATABASE_URL is required in production.");
  }

  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";
  if (!rawSiteUrl) {
    if (enforceStrict) {
      errors.push("NEXT_PUBLIC_SITE_URL is required in production.");
    }
  } else {
    try {
      new URL(rawSiteUrl);
    } catch {
      errors.push("NEXT_PUBLIC_SITE_URL must be a valid URL (e.g. https://credithelpcenter.in).");
    }
  }

  const authSecret = process.env.AUTH_SECRET?.trim() || "";
  if (enforceStrict && authSecret.length < 32) {
    errors.push("AUTH_SECRET must be at least 32 characters in production.");
  }

  const mfaEncryptionKey = process.env.MFA_ENCRYPTION_KEY?.trim() || "";
  if (enforceStrict && mfaEncryptionKey.length < 32) {
    errors.push("MFA_ENCRYPTION_KEY must be at least 32 characters in production.");
  }

  const otpHashSecret = process.env.OTP_HASH_SECRET?.trim() || "";
  if (enforceStrict && otpHashSecret.length < 32) {
    errors.push("OTP_HASH_SECRET must be at least 32 characters in production.");
  }

  if (enforceStrict && process.env.CHC_ENABLE_DEMO_MODE === "true") {
    errors.push("CHC_ENABLE_DEMO_MODE must not be enabled in production.");
  }

  if (
    enforceStrict &&
    process.env.VERCEL === "1" &&
    process.env.CHC_TEST_EMAIL_ADAPTER === "true"
  ) {
    errors.push("CHC_TEST_EMAIL_ADAPTER must not be enabled on Vercel deployments.");
  }

  if (errors.length > 0) {
    throw new Error(`[CHC-BASIC Environment Error] ${errors.join(" ")}`);
  }

  const adminHours = parsePositiveInt(process.env.ADMIN_SESSION_TTL_HOURS, 8);
  const customerDays = parsePositiveInt(process.env.CUSTOMER_SESSION_TTL_DAYS, 7);

  return {
    nodeEnv,
    databaseUrl:
      databaseUrl || "postgresql://postgres:postgres@127.0.0.1:5432/chc_dev",
    siteUrl: getSiteUrl(),
    authSecret: authSecret || "dev-only-ephemeral-auth-secret-do-not-use-in-prod",
    mfaEncryptionKey:
      mfaEncryptionKey || "dev-only-ephemeral-mfa-encryption-key-do-not-use-in-prod",
    otpHashSecret:
      otpHashSecret || "dev-only-ephemeral-otp-hmac-secret-do-not-use-in-prod",
    emailFrom:
      process.env.EMAIL_FROM?.trim() || "Credit Help Center <no-reply@credithelpcenter.in>",
    resendApiKey: process.env.RESEND_API_KEY?.trim() || "",
    googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || "",
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || "",
    adminSessionTtlMs: adminHours * 60 * 60 * 1000,
    customerSessionTtlMs: customerDays * 24 * 60 * 60 * 1000,
    demoModeEnabled: isDemoModeEnabled(),
  };
}
