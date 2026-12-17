import { describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitsForTest } from "@/lib/auth";
import {
  buildTotpUri,
  decryptMfaSecret,
  encryptMfaSecret,
  generateQrDataUrl,
  generateRecoveryCodes,
  generateSecureToken,
  generateTotpCode,
  generateTotpSecret,
  normalizeRecoveryCode,
  sha256Hex,
  verifyTotpCode,
} from "@/lib/crypto-mfa";
import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { validateEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { escapeCsvCell, sanitizeRichHtml } from "@/lib/sanitize";
import { hashPasswordScrypt, verifyPasswordScrypt } from "@/lib/seed-v1";

function computeReducingBalanceEmi(principal: number, annualRatePct: number, months: number): number {
  const monthlyRate = annualRatePct / 12 / 100;
  if (monthlyRate === 0) return Math.round(principal / months);
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}

describe("Environment Validation", () => {
  it("fails securely when required production secrets are missing", () => {
    const prevAuth = process.env.AUTH_SECRET;
    const prevMfa = process.env.MFA_ENCRYPTION_KEY;
    const prevSite = process.env.NEXT_PUBLIC_SITE_URL;
    try {
      process.env.AUTH_SECRET = "";
      process.env.MFA_ENCRYPTION_KEY = "";
      process.env.NEXT_PUBLIC_SITE_URL = "";
      expect(() => validateEnv({ strict: true })).toThrow(/CHC-BASIC Environment Error/);
    } finally {
      process.env.AUTH_SECRET = prevAuth;
      process.env.MFA_ENCRYPTION_KEY = prevMfa;
      process.env.NEXT_PUBLIC_SITE_URL = prevSite;
    }
  });

  it("blocks CHC_ENABLE_DEMO_MODE=true in strict production mode", () => {
    const prevDemo = process.env.CHC_ENABLE_DEMO_MODE;
    const prevAuth = process.env.AUTH_SECRET;
    const prevMfa = process.env.MFA_ENCRYPTION_KEY;
    const prevSite = process.env.NEXT_PUBLIC_SITE_URL;
    const prevDb = process.env.DATABASE_URL;
    try {
      process.env.DATABASE_URL = "file:./chc.db";
      process.env.NEXT_PUBLIC_SITE_URL = "https://credithelpcenter.in";
      process.env.AUTH_SECRET = "a".repeat(32);
      process.env.MFA_ENCRYPTION_KEY = "b".repeat(32);
      process.env.CHC_ENABLE_DEMO_MODE = "true";
      expect(() => validateEnv({ strict: true })).toThrow(/CHC_ENABLE_DEMO_MODE/);
    } finally {
      process.env.CHC_ENABLE_DEMO_MODE = prevDemo;
      process.env.AUTH_SECRET = prevAuth;
      process.env.MFA_ENCRYPTION_KEY = prevMfa;
      process.env.NEXT_PUBLIC_SITE_URL = prevSite;
      process.env.DATABASE_URL = prevDb;
    }
  });
});

describe("Password, Token & TOTP MFA Security", () => {
  it("hashes and verifies passwords via salted scrypt", () => {
    const hash = hashPasswordScrypt("StrongAdminPass!2026");
    expect(hash).toContain(":");
    expect(verifyPasswordScrypt("StrongAdminPass!2026", hash)).toBe(true);
    expect(verifyPasswordScrypt("WrongPassword", hash)).toBe(false);
  });

  it("generates high-entropy tokens and hashes them cleanly", () => {
    const t1 = generateSecureToken("chc_adm", 32);
    const t2 = generateSecureToken("chc_adm", 32);
    expect(t1).not.toBe(t2);
    expect(sha256Hex(t1)).toHaveLength(64);
  });

  it("encrypts/decrypts TOTP secrets, validates codes, and prevents replay", async () => {
    const secret = generateTotpSecret();
    const encrypted = encryptMfaSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptMfaSecret(encrypted)).toBe(secret);

    const uri = buildTotpUri({ secret, email: "admin@chc.test" });
    expect(uri).toContain("otpauth://totp/");
    const qr = await generateQrDataUrl(uri);
    expect(qr.startsWith("data:image/png;base64,")).toBe(true);

    const fixedNow = 1_760_000_000_000;
    const code = generateTotpCode(secret, fixedNow);
    const first = verifyTotpCode({ secret, code, lastUsedStep: null, timestampMs: fixedNow });
    expect(first.valid).toBe(true);
    expect(first.step).toBeDefined();

    // Replay at same 30s step must be rejected
    const replay = verifyTotpCode({
      secret,
      code,
      lastUsedStep: first.step!,
      timestampMs: fixedNow,
    });
    expect(replay.valid).toBe(false);
    expect(replay.replayed).toBe(true);

    // Invalid code rejected
    const invalid = verifyTotpCode({
      secret,
      code: "000000",
      lastUsedStep: null,
      timestampMs: fixedNow,
    });
    if (code !== "000000") {
      expect(invalid.valid).toBe(false);
    }
  });

  it("generates 8 unique recovery codes with verifiable SHA-256 hashes", () => {
    const { plaintextCodes, codeHashes } = generateRecoveryCodes(8);
    expect(plaintextCodes).toHaveLength(8);
    expect(codeHashes).toHaveLength(8);
    expect(sha256Hex(normalizeRecoveryCode(plaintextCodes[0]))).toBe(codeHashes[0]);
  });
});

describe("Sanitization, Rate Limiting, Demo Isolation & Financial Math", () => {
  it("strips dangerous script tags and neutralizes CSV formula injection", () => {
    const dirty = `<p>Safe</p><script>alert(1)</script><a href="javascript:evil()" onclick="steal()">Link</a>`;
    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain("<p>Safe</p>");
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");

    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("+1234")).toBe("'+1234");
  });

  it("enforces sliding window rate limits", () => {
    resetRateLimitsForTest();
    expect(checkRateLimit("unit-test-ip", 2, 60_000)).toBe(true);
    expect(checkRateLimit("unit-test-ip", 2, 60_000)).toBe(true);
    expect(checkRateLimit("unit-test-ip", 2, 60_000)).toBe(false);
  });

  it("blocks simulated financial endpoints when CHC_ENABLE_DEMO_MODE is false", async () => {
    const prev = process.env.CHC_ENABLE_DEMO_MODE;
    process.env.CHC_ENABLE_DEMO_MODE = "false";
    const blocked = requireDemoModeOrBlock();
    expect(blocked).not.toBeNull();
    expect(blocked?.status).toBe(403);
    const body = await blocked?.json();
    expect(body.statusCode).toBe("DEMO_FEATURE_DISABLED");
    process.env.CHC_ENABLE_DEMO_MODE = prev;
  });

  it("computes reducing-balance EMI accurately", () => {
    // ₹5,00,000 at 10.5% p.a. for 36 months = ₹16,251
    expect(computeReducingBalanceEmi(500000, 10.5, 36)).toBe(16251);
    expect(computeReducingBalanceEmi(120000, 0, 12)).toBe(10000);
  });
});

describe("Prisma SQLite Schema Integrity", () => {
  it("can query core relational tables in SQLite", async () => {
    const [services, settings, sections] = await Promise.all([
      prisma.service.count(),
      prisma.websiteSetting.count(),
      prisma.homepageSection.count(),
    ]);
    expect(services).toBeGreaterThanOrEqual(0);
    expect(settings).toBeGreaterThanOrEqual(0);
    expect(sections).toBeGreaterThanOrEqual(0);
  });
});
