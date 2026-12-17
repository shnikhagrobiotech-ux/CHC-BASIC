# CHC-BASIC — Admin User Guide

## 1. Logging In & Mandatory MFA

1. Open `/admin/login` (this URL is intentionally not linked on the public header).
2. Enter your administrator email and password.
3. **First-time login:** You will be prompted to enroll **Authenticator TOTP MFA** (Google Authenticator, Authy, 1Password, etc.).
   - Scan the QR code (or enter the manual secret).
   - Enter the 6-digit code to activate MFA.
   - **Save the 8 single-use recovery codes** in a secure password manager.
   - Until MFA is enrolled, administrative modules (`Enquiries`, `Services`, `CMS`, etc.) remain locked.
4. **Subsequent logins:** Enter email, password, and your current 6-digit TOTP code (or one unused recovery code).

---

## 2. Managing Enquiries (`/admin` → Enquiries)

- Filter enquiries by **search**, **status** (`New`, `Contacted`, `Interested`, `Follow-up`, `Converted`, `Closed`), **service**, **campaign source**, **staff assignee**, and **date range**.
- Click any enquiry to open the **Detail Drawer**:
  - Update status and assign a staff member.
  - Set a **Follow-up Date** (overdue and due-today indicators use `Asia/Kolkata` timezone).
  - Add **Internal Notes** (never visible to customers).
  - Use **Call** or **WhatsApp** quick actions to contact the customer.
- **CSV Export** is restricted to `SUPER_ADMIN` accounts and automatically neutralizes spreadsheet formula injection.

---

## 3. Website CMS & Content Management

- **Homepage CMS:** Edit Hero headline/description/CTAs, service section headings, calculator copy, trust badges, section visibility, and ordering. Save as **Draft**, **Preview**, **Publish Live**, or **Rollback** to a prior revision.
- **Services:** Create, edit, reorder, publish, or unpublish `/services/[slug]` pages (benefits, general eligibility, required documents, FAQs, SEO metadata). Services with linked enquiries cannot be deleted; unpublish/archive them instead.
- **Financial Products & Banks:** Manage informational loan/card listings and verified bank directory entries. Always update **Last Verified Date** before publishing rates/fees.
- **Banners, Navigation, Media, FAQs, Pages, Blogs & SEO:**
  - **Blogs:** New articles and seeded educational drafts start in `draft` status and return `404` publicly until reviewed and changed to `published`.
  - **Media:** Upload validated images (`JPG`, `PNG`, `WEBP`, `SVG`), add alt text, and copy URLs. Deletion checks references first.

---

## 4. Roles & Permissions

- **Super Admin:** Full access, including Staff Users, Website Settings, Audit Logs, CSV exports, and mandatory MFA.
- **Staff:** Can manage enquiries, services, products, banners, blogs, FAQs, and support requests; blocked from staff management, audit logs, security settings, and unrestricted customer CSV exports.
