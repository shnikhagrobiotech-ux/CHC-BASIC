# CHC-BASIC — Vercel & Neon Environment Variable Checklist

Configure these variables in **Vercel Project Settings → Environment Variables** (scoped to **Preview** for `staging/vercel-testing`, or the dedicated staging project). Never commit real values to GitHub and never prefix server secrets with `NEXT_PUBLIC_`.

---

## 1. Required Variables

| Variable | Description | Example / Generation |
|---|---|---|
| `DATABASE_URL` | Neon pooled connection string (`-pooler` host, `?sslmode=require`) | `postgresql://neondb_owner:...@ep-...-pooler.aws.neon.tech/chc_staging?sslmode=require` |
| `DIRECT_URL` | Neon direct non-pooled connection string for `prisma migrate deploy` | `postgresql://neondb_owner:...@ep-....aws.neon.tech/chc_staging?sslmode=require` |
| `NEXT_PUBLIC_SITE_URL` | Assigned Vercel staging URL (HTTPS, no trailing slash) | `https://chc-basic-staging.vercel.app` |
| `AUTH_SECRET` | 32+ byte random secret for sessions & CSRF | `openssl rand -hex 32` |
| `MFA_ENCRYPTION_KEY` | 32+ byte random key for AES-256-GCM TOTP secret encryption | `openssl rand -hex 32` |
| `OTP_HASH_SECRET` | 32+ byte random HMAC-SHA256 secret for Email OTPs | `openssl rand -hex 32` |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob Store read/write token (`vercel_blob_rw_...`) | Auto-injected when Vercel Blob Store is linked |
| `ADMIN_SETUP_TOKEN` | One-time setup token (24+ chars) required for `/api/admin/auth/setup` | `openssl rand -hex 24` |

---

## 2. Security & Staging Isolation Flags

| Variable | Required Value | Purpose |
|---|---|---|
| `CHC_ENABLE_DEMO_MODE` | `false` | Keeps `/api/BSP/*`, `/api/MSP/*`, `/api/OVI/*`, `/api/SSOSP/*` disabled (`403`) |
| `CHC_TEST_EMAIL_ADAPTER` | `false` | Strictly forbidden (`true` throws startup error when `VERCEL=1`) |
| `CHC_STAGING_MODE` | `true` | Enables `X-Robots-Tag: noindex`, `Disallow: /`, testing banner, and disables analytics |

---

## 3. Optional Customer Authentication Variables

If unset, customer `"Sign In"` is automatically hidden while public enquiries remain functional.

| Variable | Description |
|---|---|
| `RESEND_API_KEY` | Resend API key for 6-digit Email OTP delivery |
| `EMAIL_FROM` | Verified Resend sender address (e.g., `Credit Help Center <noreply@yourdomain.in>`) |
| `GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth 2.0 Client Secret *(Authorized redirect URI: `https://<vercel-domain>/api/customer/auth/google/callback`)* |

---

## 4. Vercel Project Build Settings

- **Framework Preset:** Next.js
- **Node.js Version:** `22.x`
- **Root Directory:** `.` (repository root)
- **Install Command:** `npm ci` (configured in `vercel.json`)
- **Build Command:** `npx prisma generate && npm run build` (configured in `vercel.json`)
- **Pre-Deploy Migration Step:** Run `DIRECT_URL="..." npx prisma migrate deploy` once against the Neon staging database before testing the deployment.
