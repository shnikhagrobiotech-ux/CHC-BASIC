# CHC-BASIC — Environment Configuration Guide

All runtime secrets and feature flags are validated at startup in `src/lib/env.ts` (`validateEnv({ strict: true })` in production). Never commit `.env` or actual secrets to Git.

---

## 1. Required Production Variables

| Variable | Description | Example / Generation |
|---|---|---|
| `NODE_ENV` | Runtime mode | `production` |
| `DATABASE_URL` | Persistent SQLite path outside release dir | `file:/var/lib/chc-basic/db/chc.db` |
| `NEXT_PUBLIC_SITE_URL` | Canonical HTTPS production origin (no trailing slash) | `https://credithelpcenter.in` |
| `AUTH_SECRET` | 32+ byte random hex/base64 secret for session/CSRF | `openssl rand -hex 32` |
| `MFA_ENCRYPTION_KEY` | 32-byte key for AES-256-GCM TOTP secret encryption | `openssl rand -hex 32` |
| `OTP_HASH_SECRET` | Dedicated HMAC-SHA256 key for 6-digit email OTPs | `openssl rand -hex 32` |
| `CHC_ENABLE_DEMO_MODE` | Must be `false` in production (startup fails if `true`) | `false` |
| `CHC_TEST_EMAIL_ADAPTER` | Must be `false` in production | `false` |

---

## 2. Live Customer Authentication (Free-Tier Providers)

Customer authentication uses passwordless Email OTP (Resend) and/or Google Sign-In. If neither is configured, `GET /api/customer/auth/session` sets `authAvailable: false`, and the public `"Sign In"` button is hidden while public enquiry forms remain fully functional.

### 2.1 Resend Email OTP
| Variable | Description |
|---|---|
| `RESEND_API_KEY` | API key from Resend dashboard (`re_...`) |
| `EMAIL_FROM` | Verified domain sender (e.g., `Credit Help Center <noreply@credithelpcenter.in>`) |

**Setup Checklist:**
1. Create a Resend account (Free tier: 3,000 emails/month, 100 emails/day).
2. Add and verify your sending domain in Resend: configure **SPF**, **DKIM**, and **DMARC** DNS records.
3. Generate an API key with sending permission only.
4. Set `RESEND_API_KEY`, `EMAIL_FROM`, and `OTP_HASH_SECRET` in `/etc/chc-basic/.env`.

### 2.2 Google OAuth 2.0 Sign-In
| Variable | Description |
|---|---|
| `GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth 2.0 Client Secret |

**Setup Checklist:**
1. Create a Google Cloud project and configure the **OAuth Consent Screen** (External, Production, minimal scopes: `openid`, `email`, `profile`).
2. Create **OAuth 2.0 Client ID** (Application type: **Web application**).
3. Add **Authorized JavaScript origins**: `https://credithelpcenter.in`
4. Add **Authorized redirect URI**: `https://credithelpcenter.in/api/customer/auth/google/callback`
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `/etc/chc-basic/.env`.

---

## 3. Optional Analytics & Backup Variables

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_GA4_ID` | Google Analytics 4 Measurement ID (`G-...`), disabled if empty | *(empty)* |
| `NEXT_PUBLIC_GTM_ID` | Google Tag Manager ID (`GTM-...`), disabled if empty | *(empty)* |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta Pixel ID, disabled if empty | *(empty)* |
| `CHC_BACKUP_DIR` | Persistent backup root directory | `./backups` |
| `CHC_UPLOAD_DIR` | Persistent uploaded media directory | `./public/uploads` |
| `CHC_BACKUP_DAILY_RETENTION` | Number of daily backups to retain | `7` |
| `CHC_BACKUP_WEEKLY_RETENTION` | Number of weekly backups to retain | `4` |
| `CHC_BACKUP_MONTHLY_RETENTION` | Number of monthly backups to retain | `3` |
