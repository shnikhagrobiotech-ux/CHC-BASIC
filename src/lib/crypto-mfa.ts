import crypto from "node:crypto";
import QRCode from "qrcode";
import { validateEnv } from "./env";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Keyed HMAC-SHA256 for low-entropy 6-digit OTPs so offline dictionary cracking
 * against leaked database rows is infeasible without OTP_HASH_SECRET.
 */
export function hmacOtpHex(otp: string, contextBinding = ""): string {
  const { otpHashSecret } = validateEnv({ strict: false });
  return crypto
    .createHmac("sha256", otpHashSecret)
    .update(`${contextBinding}:${otp.trim()}`, "utf8")
    .digest("hex");
}

export function verifyOtpHmac(otp: string, storedHmac: string, contextBinding = ""): boolean {
  const candidate = hmacOtpHex(otp, contextBinding);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(storedHmac, "hex");
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateSecureToken(prefix: string, byteLength = 32): string {
  return `${prefix}_${crypto.randomBytes(byteLength).toString("base64url")}`;
}

export function generateOtpDigits(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += String(crypto.randomInt(0, 10));
  }
  return code;
}

function getMfaCipherKey(): Buffer {
  const { mfaEncryptionKey } = validateEnv({ strict: false });
  return crypto.createHash("sha256").update(mfaEncryptionKey, "utf8").digest();
}

export function encryptMfaSecret(secret: string): string {
  const key = getMfaCipherKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMfaSecret(payload: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted MFA secret payload.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getMfaCipherKey();
  const iv = Buffer.from(ivB64, "base64url");
  const authTag = Buffer.from(tagB64, "base64url");
  const encrypted = Buffer.from(dataB64, "base64url");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

export function encodeBase32(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return encodeBase32(crypto.randomBytes(20));
}

export function buildTotpUri(params: {
  secret: string;
  email: string;
  issuer?: string;
}): string {
  const issuer = params.issuer ?? "Credit Help Center";
  const label = encodeURIComponent(`${issuer}:${params.email}`);
  const encIssuer = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${params.secret}&issuer=${encIssuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function generateQrDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: "M",
  });
}

function hotpAtStep(secretBase32: string, step: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step), 0);
  const hmac = crypto.createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

export function generateTotpCode(secretBase32: string, timestampMs = Date.now()): string {
  const step = Math.floor(timestampMs / 30_000);
  return hotpAtStep(secretBase32, step);
}

export function verifyTotpCode(params: {
  secret: string;
  code: string;
  lastUsedStep?: number | null;
  windowSteps?: number;
  timestampMs?: number;
}): { valid: boolean; step?: number; replayed?: boolean } {
  const normalized = params.code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(normalized)) {
    return { valid: false };
  }

  const timestampMs = params.timestampMs ?? Date.now();
  const currentStep = Math.floor(timestampMs / 30_000);
  const windowSteps = params.windowSteps ?? 1;
  const inputBuf = Buffer.from(normalized, "utf8");

  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const candidateStep = currentStep + delta;
    if (candidateStep < 0) continue;
    const expected = hotpAtStep(params.secret, candidateStep);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (crypto.timingSafeEqual(inputBuf, expectedBuf)) {
      if (
        params.lastUsedStep !== null &&
        params.lastUsedStep !== undefined &&
        candidateStep <= params.lastUsedStep
      ) {
        return { valid: false, replayed: true, step: candidateStep };
      }
      return { valid: true, step: candidateStep };
    }
  }

  return { valid: false };
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function generateRecoveryCodes(count = 8): {
  plaintextCodes: string[];
  codeHashes: string[];
} {
  const plaintextCodes: string[] = [];
  const codeHashes: string[] = [];
  for (let i = 0; i < count; i++) {
    let raw = "";
    for (let j = 0; j < 8; j++) {
      raw += RECOVERY_ALPHABET[crypto.randomInt(0, RECOVERY_ALPHABET.length)];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plaintextCodes.push(formatted);
    codeHashes.push(sha256Hex(raw));
  }
  return { plaintextCodes, codeHashes };
}
