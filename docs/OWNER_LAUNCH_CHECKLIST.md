# CHC-BASIC — Owner Launch Checklist

Complete and sign off on every item below before pointing production DNS and opening the site to the public.

---

## 1. Business & Legal Information (Admin → Settings & Pages)

- [ ] **Registered Business Name:** Confirm exact legal entity name.
- [ ] **Business Address:** Update registered/office address in Settings, Contact Us, and Footer.
- [ ] **Customer Support Number:** Replace placeholder phone number with verified business line.
- [ ] **WhatsApp Number:** Confirm official WhatsApp business number for enquiry CTAs.
- [ ] **Support Email:** Confirm official support email (e.g., `support@credithelpcenter.in`).
- [ ] **Business Operating Hours:** Confirm hours displayed on Contact Us and enquiry confirmations.
- [ ] **Privacy Policy (`/privacy-policy`):** Legal review completed; matches `consentPolicyVersion` (`v1.0-2026-12`), data retention period, and deletion request process.
- [ ] **Terms & Conditions (`/terms`):** Legal review completed.
- [ ] **Financial Services Disclaimer (`/disclaimer`):** Clearly states CHC provides information, consultation, and enquiry assistance—not guaranteed loan approval, guaranteed credit score improvement, or direct lending/issuance (unless separately licensed and disclosed).
- [ ] **Grievance Contact:** Named grievance officer, email, and response SLA published.
- [ ] **Lender / DSA Disclosures:** Only genuinely authorized partner relationships listed in Bank Directory (`isVerifiedPartner: true`).

---

## 2. Authentication & Email Setup

- [ ] **Resend Account & Domain Verification:** SPF, DKIM, and DMARC records verified for sending domain.
- [ ] **Production Email Env Vars:** `RESEND_API_KEY`, `EMAIL_FROM`, `OTP_HASH_SECRET` set; `CHC_TEST_EMAIL_ADAPTER="false"`.
- [ ] **Google Cloud OAuth 2.0:** Consent screen published; `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` set with production callback URL.
- [ ] **Live Auth Smoke Test:** Real Email OTP delivery/verification and Google Sign-In tested end-to-end on production domain.

---

## 3. Infrastructure, Security & Backups

- [ ] **GitHub Repository:** Switch `CHC-BASIC` visibility from `public` to `private`; enable branch protection on `main` and `develop`.
- [ ] **VPS & TLS:** Ubuntu 24.04 VPS provisioned, UFW active (ports 22/80/443 only), Let's Encrypt HTTPS active, `GET /api/health` returning `200 OK`.
- [ ] **Initial Super Admin:** Created via `/admin/login` setup, TOTP MFA enrolled, 8 recovery codes stored offline securely.
- [ ] **Daily Backups & Off-Site Sync:** Cron job running `npm run db:backup:retention` + encrypted off-site sync verified with an isolated restore test.
- [ ] **Content Review:** Review the 5 seeded educational blog drafts in Admin → Blogs before publishing any article.
- [ ] **Analytics (Optional):** Configure `NEXT_PUBLIC_GA4_ID` / `NEXT_PUBLIC_GTM_ID` only after owner approval and consent alignment.
