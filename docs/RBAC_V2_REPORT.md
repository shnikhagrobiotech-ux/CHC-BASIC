# CHC-BASIC — Admin RBAC V2 Report

**Branch:** `staging/vercel-testing`  
**Migration:** `prisma/migrations/0003_rbac_v2/migration.sql`  
**Date:** December 17, 2026

---

## 1. Predefined Roles & Data Scopes

| Role Code | Enquiry Scope | Customer Scope | Support Scope | Key Capabilities |
|---|---|---|---|---|
| `SUPER_ADMIN` *(Protected)* | `ALL` | `ALL` | `ALL` | Full system access, Staff, Roles & Permissions, Audit Logs, Settings, CMS publishing |
| `OPERATIONS_MANAGER` | `ALL` | `ALL` | `ALL` | Enquiry pipeline, assignments, customer records, CSV exports, support escalations, read-only `staff.view` |
| `SALES_EXECUTIVE` | `ASSIGNED` | `ASSIGNED` | `NONE` | Assigned enquiries, follow-ups, notes, creating enquiries, viewing linked customers |
| `WEBSITE_MANAGER` | `NONE` | `NONE` | `NONE` | Approve, publish, unpublish & rollback Homepage, Pages, Services, Banners, Blogs, Media, SEO (zero customer PII) |
| `CONTENT_EXECUTIVE` | `NONE` | `NONE` | `NONE` | Create/edit drafts and submit for review (`DRAFT` → `PENDING_REVIEW`); cannot publish or delete |
| `SUPPORT_EXECUTIVE` | `NONE` | `ASSIGNED` | `ASSIGNED` | View, reply, and resolve assigned support tickets & linked customer profiles (no CSV exports) |
| `LEGACY_RESTRICTED` | `ASSIGNED` | `NONE` | `ASSIGNED` | Safe migration role for pre-existing `STAFF` accounts until Super Admin assigns a V2 role |

---

## 2. API Authorization Coverage (`deny-by-default`)

All 20 `/api/admin/*` endpoints enforce mandatory TOTP MFA and `requireAdminPermission(...)` / `requireAdminFromCookies("SUPER_ADMIN")`:
- `/api/admin/overview` — Scoped queries per `permissions` and `enquiryScope`/`customerScope`/`supportScope`
- `/api/admin/enquiries` — `enquiries.view`, `enquiries.create`, `enquiries.edit`, `enquiries.assign`, `enquiries.delete`, `enquiries.export` + `buildEnquiryWhereScope()`
- `/api/admin/customers` — `customers.view`, `customers.edit`, `customers.export` + `buildCustomerWhereScope()`
- `/api/admin/tickets` — `support.view`, `support.reply`, `support.assign`, `support.close` + `buildSupportWhereScope()`
- `/api/admin/blogs`, `/api/admin/services`, `/api/admin/banners`, `/api/admin/pages` — Separate creation/edit permissions from `*.publish`
- `/api/admin/cms` — `homepage.edit`, `homepage.publish`, `homepage.rollback`
- `/api/admin/products`, `/api/admin/banks` — `products.edit`
- `/api/admin/faqs` — `faqs.edit`
- `/api/admin/navigation` — `navigation.edit`
- `/api/admin/media` — `media.upload`, `media.delete`
- `/api/admin/seo` — `seo.edit`
- `/api/admin/staff` — `staff.view` / `staff.manage` (with last active `SUPER_ADMIN` protection & immediate session revocation on role/status/password change)
- `/api/admin/roles` — `roles.manage` (blocks custom roles from holding `staff.manage`, `roles.manage`, `audit.view`, `settings.manage`)
- `/api/admin/audit` — `audit.view` (`GET`-only; immutable through application APIs)
- `/api/admin/settings` — `settings.manage`
