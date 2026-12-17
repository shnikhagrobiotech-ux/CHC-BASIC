# CHC-BASIC — Phase 4 Launch Readiness Report

**Repository:** `https://github.com/shnikhagrobiotech-ux/CHC-BASIC.git`  
**Branch:** `feature/basic-website-admin-v1`  
**Date:** December 17, 2026  
**Scope:** Basic financial services website, enquiry-generation platform, customer portal, and website administration system (feature development frozen; Phase 4 production readiness only).

---

## 1. Executive Summary

Phase 4 production hardening, public website corrections, live auth preparation, backup/recovery automation, Linux VPS deployment templates, and Lighthouse/automated test verification are complete.

**Overall Status:** **Ready for Staging / Pre-Launch Owner Configuration**  
Production deployment is intentionally held pending owner-supplied credentials (`RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, live `AUTH_SECRET` / `MFA_ENCRYPTION_KEY` / `OTP_HASH_SECRET`) and owner legal/business detail sign-off (see [OWNER_LAUNCH_CHECKLIST.md](./OWNER_LAUNCH_CHECKLIST.md)).

---

## 2. Phase 4 Changes Summary

### 2.1 Public Website, Enquiry & Admin Corrections
- **Homepage Claims (`src/components/home/HeroScoreGauge.tsx`, `src/components/home/CreditCard3D.tsx`, `src/components/Navbar.tsx`):**
  - Removed simulated `+13 pts` credit score delta indicator and `"Credit score preview"` label; replaced with `"Credit profile illustration"` and `<Link href="/enquiry?service=Credit%20Report%20Assistance">Get Credit Report Assistance</Link>`.
  - Updated card showcase caption to `"Illustrative card comparison"`.
  - Removed `"Demo credit tools"` and `"Get the app"` modal/button from `Navbar.tsx`.
  - Replaced `"Linked Accounts"` dropdown item with `"Support Requests"` (`/myaccount/support`).
  - Customer `"Sign In"` button is hidden automatically when neither Email OTP nor Google OAuth is configured (`!session.authAvailable` via `GET /api/customer/auth/session`).
- **Enquiry Forms (`src/components/EnquiryForm.tsx`, `src/app/api/enquiries/route.ts`, `prisma/schema.prisma`):**
  - `city` starts empty (`""`) and is validated server-side (`>= 2` characters).
  - `consent` starts unchecked (`false`), requires affirmative check before submission, and links to `/privacy-policy`.
  - Added optional `promoConsent` checkbox (`false` by default) and persists `consentAt`, `consentPolicyVersion` (`"v1.0-2026-12"`), and `promoConsent` in SQLite `Enquiry`.
  - Rejects sensitive fields (PAN, Aadhaar, bank statements, credit reports) at the API boundary.
- **Admin Dashboard & Blog Categories (`src/app/admin/page.tsx`, `src/components/admin/AdminOperationsModules.tsx`, `src/components/admin/AdminContentModules.tsx`):**
  - Fixed zero-value weekly chart bars to render a neutral `2px` baseline track instead of inflated bars.
  - Switched follow-up overdue / due-today date comparisons to `Asia/Kolkata` (`Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" })`).
  - Consolidated default blog category to `"Credit Score Education"` (matching `BlogIndexClient.tsx`).

### 2.2 Security, Database & Infrastructure
- **HTTP Security Headers (`next.config.ts`):** Added `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and conditional `Strict-Transport-Security`.
- **Mandatory Admin MFA (`src/lib/auth.ts`, `src/app/api/admin/overview/route.ts`, `src/app/api/admin/auth/mfa/*/route.ts`):** `requireAdminFromCookies()` enforces `mfaEnabled === true` on all privileged admin APIs (`403 MFA_ENROLLMENT_REQUIRED`) while permitting `/api/admin/auth/mfa/{status,enroll,verify}` and withholding business data on `/api/admin/overview` (`mfaEnrollmentRequired: true`) until MFA is enrolled.
- **Open-Redirect Protection (`src/lib/auth.ts`, `src/app/api/customer/auth/google/{start,callback}/route.ts`):** Added `sanitizeRedirectPath()` rejecting protocol-relative or external URLs.
- **SQLite WAL & Health Check (`src/lib/prisma.ts`, `src/app/api/health/route.ts`):** Enabled `PRAGMA journal_mode = WAL;` and `PRAGMA busy_timeout = 5000;` on startup; added `GET /api/health` running `SELECT 1;`.
- **Allowlist Analytics (`src/lib/analytics.ts`):** Replaced blocklist filtering with strict `ALLOWED_ANALYTICS_KEYS` (`service`, `source`, `category`, `calculator_type`, `article_slug`, `cta_location`).
- **Automated Backup & Retention (`scripts/backup-retention.ts`):** Consistent SQLite `VACUUM INTO` + `public/uploads` backup with configurable `7` daily / `4` weekly / `3` monthly retention and failure logging to `logs/backup-failures.log`.
- **Educational Blog Drafts (`scripts/seed-blog-drafts.ts`):** Seeds 5 educational blog posts with `status: "draft"` (never auto-published).
- **VPS & CI Templates (`deploy/*`, `.github/workflows/ci.yml`):** Added Ubuntu 24.04 installation script, Nginx reverse-proxy template, systemd unit, release deployment script, and GitHub Actions CI workflow.

---

## 3. Automated Verification Results

| Check | Command | Result |
|---|---|---|
| ESLint | `npm run lint` | **Passed** (exit code 0, 0 errors) |
| Unit & Security Tests | `npm run test` | **Passed** (16/16 tests in `tests/unit/security-and-db.test.ts`) |
| Production Build | `npm run build` | **Passed** (`next build`, 91/91 static pages generated) |
| Playwright E2E Suite | `npm run test:e2e` | **Passed** (7/7 serial workflow tests, 18.9s) |
| Backup Retention Script | `npm run db:backup:retention` | **Passed** (`tier: daily`, `retainedCount: 1`) |
| Isolated DB Restore | `verify-restore.mjs` | **Passed** (`PRAGMA integrity_check: ok`; 6 services, 10 homepage sections, 1 website setting) |
| Blog Draft Seeding | `npm run db:seed:blog-drafts` | **Passed** (`createdDrafts: 5`, `skipped: 0`) |

---

## 4. Measured Lighthouse Results (Local Production Build, Port 3022)

Measured via Lighthouse `13.9.0` against `npm run start -- -p 3022` using Chrome headless:

| Route | Desktop Perf | Desktop A11y | Desktop BP | Desktop SEO | Desktop LCP | Desktop CLS | Mobile Perf | Mobile A11y | Mobile BP | Mobile SEO | Mobile LCP | Mobile CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` | 100 | 100 | 96 | 92 | 0.4 s | 0 | 90 | 100 | 96 | 92 | 1.2 s | 0 |
| `/services/personal-loan` | 100 | 95 | 96 | 92 | 0.3 s | 0 | 92 | 95 | 96 | 92 | 0.9 s | 0 |
| `/services/credit-score` | 100 | 95 | 96 | 92 | 0.3 s | 0 | 86 | 95 | 96 | 92 | 1.7 s | 0 |
| `/calculators` | 100 | 93 | 96 | 100 | 0.2 s | 0 | 97 | 93 | 96 | 100 | 0.8 s | 0 |
| `/blog` | 100 | 100 | 96 | 100 | 0.2 s | 0 | 87 | 100 | 96 | 100 | 0.8 s | 0 |

---

## 5. Estimated Monthly Operating Cost (Single Linux VPS Stack)

| Item | Free / Low-Cost Tier Estimate | Notes |
|---|---|---|
| Single Linux VPS (Ubuntu 24.04, 2 vCPU, 2–4 GB RAM) | ~\$6–\$12 / month | Hosts Next.js, SQLite, Nginx, Certbot |
| Domain & DNS | ~\$1–\$2 / month (annualized) | `.in` / `.com` domain |
| Let's Encrypt HTTPS | \$0 | Automated via Certbot |
| Resend Email OTP | \$0 (Free Tier: 3,000 emails/month, 100/day) | Upgrade only if OTP volume exceeds free tier |
| Google OAuth Sign-In | \$0 | Standard Google Cloud OAuth 2.0 |
| Off-site Encrypted Backup Storage (e.g., S3/R2/B2 10–20 GB) | ~\$0–\$1 / month | Daily SQLite + media snapshots |
| **Total Estimated Baseline** | **~\$7–\$15 / month** | Zero paid SMS/WhatsApp OTP or bureau API fees |

---

## 6. Remaining Configuration & Launch Blockers

1. **Live Email OTP (`RESEND_API_KEY`, `EMAIL_FROM`, `OTP_HASH_SECRET`):** Currently tested via isolated test adapter (`CHC_TEST_EMAIL_ADAPTER=true`). Real email delivery cannot be claimed until Resend domain DNS (SPF/DKIM/DMARC) and API keys are configured.
2. **Live Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`):** Requires Google Cloud OAuth consent screen and production callback URL configuration.
3. **Production Secrets & Domain (`AUTH_SECRET`, `MFA_ENCRYPTION_KEY`, `NEXT_PUBLIC_SITE_URL`):** Must be generated uniquely on the production VPS.
4. **Owner Legal & Business Content Sign-Off:** Business address, registered name, phone/WhatsApp numbers, grievance officer, Privacy Policy, Terms, and Disclaimer must be reviewed and approved before public launch.
5. **GitHub Repository Privacy & Branch Protection:** `CHC-BASIC` is currently `public` with branch protection disabled; owner should switch visibility to `private` and enable protection on `main` and `develop`.
