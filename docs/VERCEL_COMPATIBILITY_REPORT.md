# CHC-BASIC — Vercel & Neon PostgreSQL Compatibility Report

**Branch:** `staging/vercel-testing`  
**Baseline:** `d7f8ce67d0b42a9d3bfdd845ba954ab0258699c9` (`feature/basic-website-admin-v1` remains SQLite-compatible)  
**Target Platform:** Vercel Serverless / Next.js 16 + Neon PostgreSQL + Vercel Blob

---

## 1. Vercel Compatibility Matrix

| Area | Original (`feature/basic-website-admin-v1`) | Issue on Vercel Serverless | Resolution on `staging/vercel-testing` | Status |
|---|---|---|---|---|
| **Database Provider** | SQLite (`file:./chc.db`) | Ephemeral serverless filesystem cannot persist SQLite | Switched `prisma/schema.prisma` to `postgresql` with pooled `DATABASE_URL` and `DIRECT_URL` (Neon) | **Resolved** |
| **SQLite Raw PRAGMAs** | `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 5000` in `src/lib/prisma.ts` | Invalid SQL syntax in PostgreSQL | Removed SQLite PRAGMAs from `src/lib/prisma.ts` | **Resolved** |
| **Prisma Migrations** | `db push` | Production/staging requires version-controlled migrations | Generated PostgreSQL `prisma/migrations/0001_init/migration.sql` + `migration_lock.toml` (`postgresql`); use `prisma migrate deploy` | **Resolved** |
| **Media Uploads** | `fs.writeFileSync` / `fs.unlinkSync` in `public/uploads` (`src/app/api/admin/media/route.ts`) | Vercel runtime filesystem is read-only / ephemeral | Replaced with `@vercel/blob` (`put` / `del`), public Blob URLs, CSP `img-src` updated for `*.public.blob.vercel-storage.com` | **Resolved** |
| **Database Initialization** | `ensureDatabaseReady()` in `src/lib/db-store.ts` | Must be idempotent and PostgreSQL-safe without seeding fake offers or admin passwords | Verified pure Prisma ORM queries (`findUnique`, `count`, `create`); seeds only baseline settings, homepage sections, services, and FAQs | **Compatible** |
| **Admin One-Time Setup** | Unrestricted `POST /api/admin/auth/setup` when `adminUser.count() === 0` | Publicly exposed setup window before first admin is created | Hardened to require server-configured `ADMIN_SETUP_TOKEN` (24+ chars, timing-safe check) and disables automatically once 1st admin exists | **Resolved** |
| **Sessions & OTPs** | Prisma `Session` & `PendingOtp` models | Must persist across serverless invocations | Stored in PostgreSQL via Prisma; hashed at rest | **Compatible** |
| **Rate Limiting** | `AuthRateLimit` SQLite/Prisma model + in-memory helper | Serverless memory resets per cold start | Persistent `AuthRateLimit` table in PostgreSQL handles login & OTP limits across instances | **Compatible** |
| **Backup Scripts** | `scripts/backup-retention.ts` (`VACUUM INTO` local SQLite) | Not applicable to Neon PostgreSQL on Vercel | Neon provides managed branching & point-in-time recovery; local SQLite backup scripts retained only on `feature/basic-website-admin-v1` | **Documented** |
| **Build-Time DB Access** | `next build` with `cacheComponents` & `◐` partial prerendered routes | Build must not fail when runtime DB is absent | Verified `validateEnv()` skips strict runtime checks during `phase-production-build`; `vercel.json` runs `npx prisma generate && npm run build` | **Compatible** |
| **Hardcoded Localhost** | `LOCAL_DEV_FALLBACK_URL` in `src/lib/env.ts` | Production/staging must use canonical `NEXT_PUBLIC_SITE_URL` | `validateEnv()` requires valid `NEXT_PUBLIC_SITE_URL` in production; `vercel.json` & env checklist enforce staging URL | **Compatible** |
| **Test Email Adapter** | `CHC_TEST_EMAIL_ADAPTER` | Must never run on public Vercel deployments | `validateEnv()` explicitly rejects `CHC_TEST_EMAIL_ADAPTER=true` when `VERCEL=1` | **Resolved** |
| **Legacy Demo APIs** | `/api/BSP/*`, `/api/MSP/*`, `/api/OVI/*`, `/api/SSOSP/*` (`src/lib/store.ts`) | Must stay blocked on staging/production | Gated by `requireDemoModeOrBlock()` (`403`); `validateEnv()` blocks `CHC_ENABLE_DEMO_MODE=true` | **Compatible** |
| **Staging Isolation** | Public indexing / analytics | Staging must not be indexed or pollute production analytics | `isStagingMode()` (`CHC_STAGING_MODE=true` or `VERCEL_ENV=preview`) adds `X-Robots-Tag: noindex, nofollow, noarchive`, `Disallow: /` in `robots.ts`, disables `<AnalyticsScripts />`, and displays a testing banner | **Resolved** |

---

## 2. PostgreSQL Migration Report (`0001_init`)

- **Schema:** `prisma/schema.prisma` (`provider = "postgresql"`, `url = env("DATABASE_URL")`, `directUrl = env("DIRECT_URL")`).
- **Migration Artifact:** `prisma/migrations/0001_init/migration.sql` generated directly from the Prisma schema via `prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`, with `prisma/migrations/migration_lock.toml` set to `provider = "postgresql"`.
- **Models Included:** `AdminUser`, `AdminRecoveryCode`, `Session`, `AuditLog`, `AuthRateLimit`, `Customer`, `PendingOtp`, `SupportRequest`, `Enquiry`, `Service`, `FinancialProduct`, `BankDirectory`, `HomepageSection`, `HomepageRevision`, `Page`, `Banner`, `NavigationItem`, `MediaAsset`, `FAQ`, `BlogPost`, `WebsiteSetting`, preserving all unique constraints, foreign keys, cascades, and indexes.
- **Controlled Staging Migration Command:**
  ```bash
  npx prisma migrate deploy
  ```
  *(Executed against `DIRECT_URL` during staging database setup or controlled release step — never destructively reset on preview builds.)*
