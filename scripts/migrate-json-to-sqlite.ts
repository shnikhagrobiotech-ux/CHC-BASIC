import fs from "node:fs";
import path from "node:path";
import { ensureDatabaseReady, replaceNavigationInDb } from "../src/lib/db-store";
import { prisma } from "../src/lib/prisma";
import { sanitizeRichHtml } from "../src/lib/sanitize";
import type { DatabaseState } from "../src/lib/types";

interface MigrationStats {
  imported: number;
  skipped: number;
}

async function runMigration() {
  const rootDir = process.cwd();
  const jsonPath = path.join(rootDir, "data", "paisabazaar-db.json");
  const sqlitePath = path.join(rootDir, "prisma", "chc.db");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(rootDir, "backups", `migration-${stamp}`);

  fs.mkdirSync(backupDir, { recursive: true });

  if (fs.existsSync(sqlitePath)) {
    fs.copyFileSync(sqlitePath, path.join(backupDir, "chc.db"));
  }
  if (fs.existsSync(jsonPath)) {
    fs.copyFileSync(jsonPath, path.join(backupDir, "paisabazaar-db.json"));
  }

  await ensureDatabaseReady();

  const report: Record<string, MigrationStats> = {
    services: { imported: 0, skipped: 0 },
    products: { imported: 0, skipped: 0 },
    banners: { imported: 0, skipped: 0 },
    pages: { imported: 0, skipped: 0 },
    media: { imported: 0, skipped: 0 },
    enquiries: { imported: 0, skipped: 0 },
    customers: { imported: 0, skipped: 0 },
    simulatedDataExcluded: { imported: 0, skipped: 0 },
  };

  if (!fs.existsSync(jsonPath)) {
    console.log(
      JSON.stringify(
        {
          status: "completed_without_legacy_json",
          backupDir,
          message: "No data/paisabazaar-db.json found; SQLite initialized with baseline website catalog.",
          report,
        },
        null,
        2
      )
    );
    return;
  }

  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as Partial<DatabaseState>;

  // Count simulated/demo datasets explicitly skipped by design
  report.simulatedDataExcluded.skipped +=
    (raw.bureaus ? Object.keys(raw.bureaus).length : 0) +
    (raw.offers?.length ?? 0) +
    (raw.finvuAccounts?.length ?? 0) +
    (raw.walletTransactions?.length ?? 0) +
    (raw.invoices?.length ?? 0) +
    (raw.disputeIssues?.items?.length ?? 0);

  // Services
  for (const s of raw.services ?? []) {
    if (!s?.slug || !s?.name) {
      report.services.skipped++;
      continue;
    }
    const exists = await prisma.service.findUnique({ where: { slug: s.slug } });
    if (exists) {
      report.services.skipped++;
      continue;
    }
    await prisma.service.create({
      data: {
        id: s.id,
        name: s.name,
        category: s.category,
        slug: s.slug,
        icon: s.icon ?? "banknote",
        featuredImage: s.featuredImage ?? "/credit-help-center-logo.jpg",
        shortDescription: s.shortDescription ?? "",
        detailedDescription: s.detailedDescription ?? "",
        benefitsJson: JSON.stringify(s.benefits ?? []),
        eligibilityInfo: s.eligibilityInfo ?? "",
        requiredDocumentsJson: JSON.stringify(s.requiredDocuments ?? []),
        faqsJson: JSON.stringify(s.faqs ?? []),
        ctaLabel: s.ctaLabel ?? "Enquire Now",
        ctaDestination: s.ctaDestination ?? "/enquiry",
        displayOrder: s.displayOrder ?? 1,
        active: s.active !== false,
        metaTitle: s.seo?.metaTitle ?? "",
        metaDescription: s.seo?.metaDescription ?? "",
        canonicalUrl: s.seo?.canonicalUrl ?? `/services/${s.slug}`,
        ogImage: s.seo?.ogImage ?? "/credit-help-center-logo.jpg",
        noIndex: Boolean(s.seo?.noIndex),
      },
    });
    report.services.imported++;
  }

  // Financial Products
  for (const p of raw.products ?? []) {
    if (!p?.id || !p?.name) {
      report.products.skipped++;
      continue;
    }
    const exists = await prisma.financialProduct.findUnique({ where: { id: p.id } });
    if (exists) {
      report.products.skipped++;
      continue;
    }
    await prisma.financialProduct.create({
      data: {
        id: p.id,
        name: p.name,
        category: p.category ?? "Personal Loan",
        lenderName: p.lenderName ?? "Partner",
        lenderLogo: p.lenderLogo ?? "/credit-help-center-logo.jpg",
        productImage: p.productImage ?? "/credit-help-center-logo.jpg",
        description: p.description ?? "",
        interestRateOrApr: p.interestRateOrApr ?? "",
        fees: p.fees ?? "",
        eligibilityInfo: p.eligibilityInfo ?? "",
        termsAndConditions: p.termsAndConditions ?? "",
        ctaLabel: p.ctaLabel ?? "Enquire Now",
        externalUrl: p.externalUrl ?? "/enquiry",
        featured: Boolean(p.featured),
        active: p.active !== false,
        displayOrder: p.displayOrder ?? 1,
      },
    });
    report.products.imported++;
  }

  // Banners
  for (const b of raw.banners ?? []) {
    if (!b?.id || !b?.title) {
      report.banners.skipped++;
      continue;
    }
    const exists = await prisma.banner.findUnique({ where: { id: b.id } });
    if (exists) {
      report.banners.skipped++;
      continue;
    }
    await prisma.banner.create({
      data: {
        id: b.id,
        eyebrow: b.eyebrow ?? "",
        title: b.title,
        description: b.description ?? "",
        desktopImage: b.desktopImage ?? "/credit-help-center-logo.jpg",
        mobileImage: b.mobileImage ?? "/credit-help-center-logo.jpg",
        ctaLabel: b.ctaLabel ?? "Learn More",
        destinationUrl: b.destinationUrl ?? "/enquiry",
        highlightsJson: JSON.stringify(b.highlights ?? []),
        displayOrder: b.displayOrder ?? 1,
        active: b.active !== false,
      },
    });
    report.banners.imported++;
  }

  // CMS Pages
  for (const pg of raw.pages ?? []) {
    if (!pg?.slug || !pg?.title) {
      report.pages.skipped++;
      continue;
    }
    const exists = await prisma.page.findUnique({ where: { slug: pg.slug } });
    if (exists) {
      report.pages.skipped++;
      continue;
    }
    await prisma.page.create({
      data: {
        id: pg.id,
        title: pg.title,
        slug: pg.slug,
        pageType: pg.pageType ?? "custom",
        summary: pg.summary ?? "",
        contentHtml: sanitizeRichHtml(pg.contentHtml ?? ""),
        status: pg.status === "draft" ? "draft" : "published",
        metaTitle: pg.seo?.metaTitle ?? "",
        metaDescription: pg.seo?.metaDescription ?? "",
        canonicalUrl: pg.seo?.canonicalUrl ?? `/${pg.slug}`,
        ogImage: pg.seo?.ogImage ?? "/credit-help-center-logo.jpg",
        noIndex: Boolean(pg.seo?.noIndex),
      },
    });
    report.pages.imported++;
  }

  // Media
  for (const m of raw.media ?? []) {
    if (!m?.url || !m?.filename) {
      report.media.skipped++;
      continue;
    }
    const exists = await prisma.mediaAsset.findUnique({ where: { url: m.url } });
    if (exists) {
      report.media.skipped++;
      continue;
    }
    await prisma.mediaAsset.create({
      data: {
        id: m.id,
        url: m.url,
        filename: m.filename,
        altText: m.altText ?? "",
        mimeType: m.mimeType ?? "image/jpeg",
        sizeBytes: m.sizeBytes ?? 0,
        uploadedBy: m.uploadedBy ?? "Migration",
      },
    });
    report.media.imported++;
  }

  // Legitimate Enquiries (only validated non-demo records)
  for (const enq of raw.enquiries ?? []) {
    const mobile = String(enq?.mobileNo ?? "").replace(/\D/g, "");
    if (
      !enq?.referenceNo ||
      !enq?.fullName ||
      enq.fullName.trim().length < 2 ||
      mobile.length !== 10 ||
      mobile === "0000000000" ||
      mobile === "9876543210" ||
      !enq.consent
    ) {
      report.enquiries.skipped++;
      continue;
    }
    const exists = await prisma.enquiry.findUnique({ where: { referenceNo: enq.referenceNo } });
    if (exists) {
      report.enquiries.skipped++;
      continue;
    }
    await prisma.enquiry.create({
      data: {
        referenceNo: enq.referenceNo,
        fullName: enq.fullName.trim(),
        mobileNo: mobile,
        email: enq.email ?? "",
        city: enq.city ?? "Gurugram",
        interestedService: enq.interestedService ?? "General Enquiry",
        message: enq.message ?? "",
        consent: true,
        sourcePage: enq.source ?? "Legacy JSON Import",
        status: enq.status ?? "New",
        followUpDate: enq.followUpDate ?? "",
        internalNotes: enq.internalNotes ?? "",
        assignedStaff: enq.assignedStaff ?? "Unassigned",
      },
    });
    report.enquiries.imported++;
  }

  // Customers (excluding Seed Demo & placeholders)
  for (const c of raw.customers ?? []) {
    const mobile = String(c?.mobileNo ?? "").replace(/\D/g, "");
    if (
      !c?.fullName ||
      mobile.length !== 10 ||
      c.source === "Seed Demo" ||
      mobile === "0000000000" ||
      mobile === "9876543210"
    ) {
      report.customers.skipped++;
      continue;
    }
    const exists = await prisma.customer.findUnique({ where: { mobileNo: mobile } });
    if (exists) {
      report.customers.skipped++;
      continue;
    }
    await prisma.customer.create({
      data: {
        fullName: c.fullName.trim(),
        mobileNo: mobile,
        emailId: c.emailId ?? "",
        city: c.city ?? "Gurugram",
        employmentType: c.employmentType ?? "Salaried",
        source: c.source ?? "Enquiry",
        status: c.status === "Inactive" ? "Inactive" : "Active",
      },
    });
    report.customers.imported++;
  }

  if (raw.navigation && (await prisma.navigationItem.count()) === 0) {
    await replaceNavigationInDb(raw.navigation);
  }

  console.log(
    JSON.stringify(
      {
        status: "migration_completed",
        backupDir,
        report,
      },
      null,
      2
    )
  );
}

runMigration()
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
