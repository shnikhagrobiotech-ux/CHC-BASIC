# CHC-BASIC — Security Audit Report

**Audit Date:** December 17, 2026  
**Branch:** `feature/basic-website-admin-v1`  
**Scope:** Application security controls, API route authorization, database isolation, HTTP headers, and dependency vulnerability audit.

---

## 1. Security Controls Verified

| Control | Implementation | Verification |
|---|---|---|
| **Password Hashing** | Salted `crypto.scryptSync` (`hashPasswordScrypt`, `verifyPasswordScrypt` in `src/lib/seed-v1.ts`) | Unit test passed |
| **Session Management** | Database-backed `Session` tokens (`sha256Hex` hashed at rest), `HttpOnly`, `SameSite=Lax`, `Secure` in production, explicit expiration & revocation | Unit + E2E test passed |
| **Mandatory Admin MFA** | AES-256-GCM encrypted TOTP secrets (`src/lib/crypto-mfa.ts`), replay protection (`lastTotpStep`), 8 single-use hashed recovery codes, `requireAdminFromCookies()` blocks all privileged APIs (`403 MFA_ENROLLMENT_REQUIRED`) until enrolled, Super Admin MFA disable blocked (`403`) | Unit + E2E test passed |
| **Role-Based Access Control** | Server-side `SUPER_ADMIN` vs `STAFF` enforcement (`requireAdminFromCookies("SUPER_ADMIN")`); `STAFF` blocked (`403`) from `/api/admin/staff`, `/api/admin/audit`, `/api/admin/customers?export=csv` | E2E test passed |
| **Persistent Rate Limiting** | SQLite-backed `AuthRateLimit` counters surviving server restarts (`checkPersistentRateLimit`) | Unit + E2E (`429`) passed |
| **Email OTP Security** | Keyed HMAC-SHA256 (`OTP_HASH_SECRET`), 6-digit CSPRNG, 5-min TTL, 60s resend cooldown, 5 max attempts, single-use invalidation, generic anti-enumeration responses | Unit + E2E passed |
| **Google OAuth Security** | PKCE + state cookie, verified email check, account linking without duplicates, `sanitizeRedirectPath()` open-redirect guard | Code verified |
| **CSRF & Origin Protection** | `validateCsrfOrigin()` checks `Origin` / `Sec-Fetch-Site` on state-changing mutations | Unit + E2E (`403`) passed |
| **Legacy Financial API Isolation** | `/api/BSP/*`, `/api/MSP/*`, `/api/OVI/*`, `/api/SSOSP/*` blocked (`403`) in production via `requireDemoModeOrBlock()`; `validateEnv({ strict: true })` forbids `CHC_ENABLE_DEMO_MODE=true` in production | Unit + E2E (`403`) passed |
| **Enquiry Input & PII Protection** | Rejects PAN/Aadhaar/document fields (`400`), requires explicit unchecked-by-default consent + timestamp/version, strips PII from analytics via strict `ALLOWED_ANALYTICS_KEYS` allowlist | Unit + E2E passed |
| **XSS, SQLi & CSV Protection** | Prisma parameterized queries, `sanitizeRichHtml()` for CMS/blog HTML, `escapeCsvCell()` formula-injection neutralization | Unit tests passed |
| **HTTP Security Headers** | `next.config.ts` sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and conditional `Strict-Transport-Security` | Configured & built |

---

## 2. Dependency Vulnerability Audit (`npm audit`)

### Production Dependencies (`npm audit --omit=dev`)
- **Finding:** `4 high` severity vulnerabilities in transitive dependencies of `prisma` CLI (`@prisma/config` -> `deepmerge-ts <8.0.0` [GHSA-ggr8-5vv4-36mx] and `effect <=3.22.0` [GHSA-7589-6fvf-x4pw]).
- **Impact & Mitigation:** `prisma` is listed in `dependencies` for `npx prisma migrate deploy` / `db push` CLI operations and is not executed on untrusted user input at runtime (`@prisma/client` runtime queries do not invoke `@prisma/config`). Fixing requires a major upgrade to `prisma@7.10.1` (breaking change); scheduled for post-launch maintenance window.

### Development Dependencies (`npm audit`)
- **Finding:** `3` additional dev-only vulnerabilities (`1 moderate` in `@vitest/mocker`, `2 critical` in `tinypool <=2.1.1` via `vitest` test runner).
- **Impact & Mitigation:** `vitest` and `tinypool` are `devDependencies` only and are never installed or executed in production (`npm ci --omit=dev` or unused at runtime). Upgrading requires `vitest@5.1.2` (breaking change).

---

## 3. Repository & Operational Recommendations

1. **Switch GitHub Repository to Private:** `CHC-BASIC` is currently `public`. Make it `private` before adding any real business assets or team workflows.
2. **Enable Branch Protection:** Protect `main` and `develop` (require PR reviews + passing `ci.yml` checks).
3. **Never Enable `CHC_TEST_EMAIL_ADAPTER` or `CHC_ENABLE_DEMO_MODE` in Production:** Verified by `validateEnv({ strict: true })`.
