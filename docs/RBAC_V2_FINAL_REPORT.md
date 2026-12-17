# CHC-BASIC — RBAC V2.1 Final Security Verification & Acceptance Report

**Repository:** `https://github.com/shnikhagrobiotech-ux/CHC-BASIC.git`  
**Branch:** `staging/vercel-testing`  
**Migration:** `prisma/migrations/0003_rbac_v2/migration.sql`  
**Date:** December 17, 2026

---

## 1. Executive Summary

RBAC V2.1 upgrades CHC-BASIC's admin access control from a two-role model (`SUPER_ADMIN` / `STAFF`) into a deny-by-default, 6-role + custom-role permission and record-scoping architecture with mandatory TOTP MFA for every staff account, separation of CMS drafting from publishing, and server-side record-level isolation across PostgreSQL and Vercel serverless routes.

---

## 2. Predefined Roles & Data Access Scopes

| Role Code | Enquiry Scope | Customer Scope | Support Scope | Primary Capabilities & Restrictions |
|---|---|---|---|---|
| `SUPER_ADMIN` *(Protected)* | `ALL` | `ALL` | `ALL` | All 49 permissions; protected against modification/deletion; last active Super Admin cannot be removed or suspended |
| `OPERATIONS_MANAGER` | `ALL` | `ALL` | `ALL` | Full enquiry & customer pipeline, assignments, CSV exports, support escalations, read-only `staff.view`; blocked from `staff.manage`, `roles.manage`, `audit.view`, `settings.manage`, and creating `SUPER_ADMIN` |
| `SALES_EXECUTIVE` | `ASSIGNED` | `ASSIGNED` | `NONE` | Assigned enquiries only (`assignedStaffId`), linked customers, notes, follow-ups; blocked from `enquiries.assign`, `enquiries.export`, CMS, and other executives' records |
| `WEBSITE_MANAGER` | `NONE` | `NONE` | `NONE` | Approve, publish, unpublish & rollback Homepage, Pages, Services, Products, Banks, Banners, Blogs, Media, FAQs, Navigation, SEO; zero customer PII access (`403` on `/api/admin/customers`) |
| `CONTENT_EXECUTIVE` | `NONE` | `NONE` | `NONE` | Create/edit drafts (`services`, `products`, `banks`, `pages`, `banners`, `blogs`, `faqs`, `seo`, `media.upload`) and submit for review (`draft` → `pending_review`); blocked (`403 FORBIDDEN_PUBLISH`) from publishing or deleting |
| `SUPPORT_EXECUTIVE` | `NONE` | `ASSIGNED` | `ASSIGNED` | View, reply, and resolve assigned support tickets + minimal ticket-contact customer info; blocked from enquiries, CMS, and CSV exports (`403`) |
| `LEGACY_RESTRICTED` | `ASSIGNED` | `NONE` | `ASSIGNED` | Restricted migration role for pre-existing `STAFF` accounts (`dashboard.view`, `enquiries.view`, `support.view`) until Super Admin explicitly assigns a V2 role |

---

## 3. Granular Permission Matrix (49 `module.action` Permissions)

- **Dashboard:** `dashboard.view`
- **Enquiries:** `enquiries.view`, `enquiries.create`, `enquiries.edit`, `enquiries.assign`, `enquiries.delete`, `enquiries.export`
- **Customers:** `customers.view`, `customers.edit`, `customers.export`
- **Services:** `services.create`, `services.edit`, `services.publish`
- **Products (Separated):** `products.view`, `products.create`, `products.edit`, `products.publish`, `products.delete`
- **Banks (Separated):** `banks.view`, `banks.create`, `banks.edit`, `banks.publish`, `banks.delete`
- **Homepage CMS:** `homepage.edit`, `homepage.publish`, `homepage.rollback`
- **Pages:** `pages.edit`, `pages.publish`
- **Banners:** `banners.edit`, `banners.publish`
- **Navigation:** `navigation.edit`
- **Media:** `media.upload`, `media.delete`
- **Blogs:** `blogs.create`, `blogs.edit`, `blogs.publish`
- **FAQs (Separated):** `faqs.edit`, `faqs.publish`
- **SEO (Separated):** `seo.edit`, `seo.publish`
- **Support:** `support.view`, `support.reply`, `support.assign`, `support.close`
- **Protected Administration (`isSuperOnly`):** `staff.view`, `staff.manage`, `roles.manage`, `audit.view`, `settings.manage`

*(Custom roles are strictly allowlisted against `VALID_PERMISSION_CODES` and blocked from holding `isSuperOnly` permissions with `403 PROTECTED_PERMISSION_FORBIDDEN` or unknown codes with `400 INVALID_PERMISSIONS`.)*

---

## 4. Complete Admin Endpoint Authorization Matrix

Every `/api/admin/*` route enforces mandatory TOTP MFA (`403 MFA_ENROLLMENT_REQUIRED` before enrollment, except `/api/admin/auth/mfa/{status,enroll,verify}`, `/api/admin/auth/logout`, `/api/admin/auth/session`, and pre-MFA `/api/admin/overview` returning empty arrays):

| Endpoint | Methods | Required Permissions & Scope |
|---|---|---|
| `/api/admin/overview` | `GET` | Authenticated admin; filters metrics, queries, and payloads by `permissions` and `enquiryScope` / `customerScope` / `supportScope` |
| `/api/admin/enquiries` | `GET`, `POST`, `PATCH`, `DELETE` | `enquiries.view` / `enquiries.export` / `enquiries.create` / `enquiries.edit` / `enquiries.assign` / `enquiries.delete` + `buildEnquiryWhereScope()` |
| `/api/admin/customers` | `GET`, `PATCH` | `customers.view` / `customers.export` / `customers.edit` + `buildCustomerWhereScope()` + data minimization for `SUPPORT_EXECUTIVE` |
| `/api/admin/tickets` | `GET`, `PATCH` | `support.view` / `support.reply` / `support.assign` / `support.close` + `buildSupportWhereScope()` |
| `/api/admin/services` | `GET`, `POST`, `PATCH`, `DELETE` | `services.create` / `services.edit` / `services.publish` (`active` changes require `services.publish`) |
| `/api/admin/products` | `GET`, `POST`, `PATCH`, `DELETE` | `products.view` / `products.create` / `products.edit` / `products.publish` / `products.delete` |
| `/api/admin/banks` | `GET`, `POST`, `PATCH`, `DELETE` | `banks.view` / `banks.create` / `banks.edit` / `banks.publish` / `banks.delete` |
| `/api/admin/cms` | `GET`, `PUT`, `POST` | `homepage.edit` / `homepage.publish` / `homepage.rollback` |
| `/api/admin/pages` | `GET`, `POST`, `PATCH`, `DELETE` | `pages.edit` / `pages.publish` |
| `/api/admin/banners` | `GET`, `POST`, `PATCH`, `DELETE` | `banners.edit` / `banners.publish` |
| `/api/admin/navigation` | `GET`, `PUT` | `navigation.edit` |
| `/api/admin/media` | `GET`, `POST`, `PATCH`, `DELETE` | `media.upload` / `media.delete` (Vercel Blob storage) |
| `/api/admin/blogs` | `GET`, `POST`, `PATCH`, `DELETE` | `blogs.create` / `blogs.edit` / `blogs.publish` (`draft` → `pending_review` → `published` → `archived`) |
| `/api/admin/faqs` | `GET`, `POST`, `PATCH`, `DELETE` | `faqs.edit` / `faqs.publish` |
| `/api/admin/seo` | `GET`, `PUT` | `seo.edit` / `seo.publish` |
| `/api/admin/staff` | `GET`, `POST`, `PATCH`, `DELETE` | `staff.view` / `staff.manage` (protects last `SUPER_ADMIN`, revokes sessions on role/status/password change) |
| `/api/admin/roles` | `GET`, `POST`, `PATCH`, `DELETE` | `roles.manage` / `staff.manage` (allowlists permissions, protects system roles) |
| `/api/admin/audit` | `GET` | `audit.view` (`GET`-only immutable audit trail) |
| `/api/admin/settings` | `GET`, `PUT` | `settings.manage` |

---

## 5. Staff Migration Verification (`STAFF` → `LEGACY_RESTRICTED`)

- During `ensureRbacSeeded()` (`src/lib/rbac.ts`), any existing `AdminUser` lacking an `AdminUserRole` assignment is migrated non-destructively:
  - `role === "SUPER_ADMIN"` → assigned `SUPER_ADMIN`.
  - `role === "STAFF"` → assigned `LEGACY_RESTRICTED` (`legacyRoleNotice: true`), which grants only `dashboard.view`, `enquiries.view` (`ASSIGNED` scope), and `support.view` (`ASSIGNED` scope), with `customerScope = NONE`.
  - Existing accounts, sessions, and assigned enquiries/tickets are preserved without automatic permission elevation until a Super Admin explicitly assigns a V2 role.

---

## 6. Verification & Dependency Audit Results

- **ESLint (`npm run lint`):** Passed (0 errors, 0 warnings).
- **Vitest (`npm run test` against Neon PostgreSQL):** **20/20 passed** across `tests/unit/security-and-db.test.ts` (16/16) and `tests/unit/rbac-v2.test.ts` (4/4).
- **Next.js Production Build (`npm run build`):** Passed (92/92 static/partial pages compiled).
- **Playwright 6-Role E2E Suite (`tests/e2e/rbac-v2.spec.ts` against isolated Neon `e2e_test` schema):** Verified Super Admin setup, mandatory MFA (`403 MFA_ENROLLMENT_REQUIRED`), invalid TOTP rejection, custom role allowlisting & escalation blocking, `SALES_EXECUTIVE` IDOR/assignment isolation, `CONTENT_EXECUTIVE` draft-only enforcement, `WEBSITE_MANAGER` approval & zero-PII isolation, `SUPPORT_EXECUTIVE` CSV/enquiry blocking, `OPERATIONS_MANAGER` `SUPER_ADMIN`-creation blocking, and clean role-specific UI screenshots.
- **Production Dependency Audit (`npm audit --omit=dev`):**
  - `8 high` severity transitive vulnerabilities in CLI/SDK packages (`prisma` CLI `@prisma/config` → `deepmerge-ts`, `effect`; `@vercel/blob` → `@vercel/oidc` → `@vercel/cli-config` → `zod <4.6.6`). Neither `@prisma/config` nor `@vercel/cli-config` parses untrusted end-user input at runtime; upgrading requires breaking major bumps (`prisma@7.10.1`, `@vercel/blob@2.4.0`).

---

## 7. Predefined Role Screenshots

- `SUPER_ADMIN`: `rbac_super_admin_1440.png`
- `OPERATIONS_MANAGER`: `rbac_operations_manager_1440.png`
- `SALES_EXECUTIVE`: `rbac_sales_executive_1440.png`
- `WEBSITE_MANAGER`: `rbac_website_manager_1440.png`
- `CONTENT_EXECUTIVE`: `rbac_content_executive_1440.png`
- `SUPPORT_EXECUTIVE`: `rbac_support_executive_1440.png`

---

## 8. Remaining Security Limitations

1. Live customer Email OTP (`RESEND_API_KEY`, `EMAIL_FROM`) and Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) remain unconfigured on staging, keeping customer sign-in disabled while public enquiries operate normally.
2. Vercel Deployment Protection (`ssoProtection: all_except_custom_domains`) remains enabled on `chc-basic-staging` for testing isolation.
