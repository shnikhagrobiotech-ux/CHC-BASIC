import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { sanitizeRichHtml } from "./sanitize";
import {
  createSeedBanners,
  createSeedHomepageContent,
  createSeedMedia,
  createSeedNavigation,
  createSeedPages,
  createSeedProducts,
  createSeedServices,
  createSeedSettings,
  createSeedStaffUsers,
} from "./seed-v1";
import type {
  AuditLogEntry,
  BannerItem,
  CmsPage,
  CustomerRecord,
  EnquiryRecord,
  EnquiryStatus,
  FinancialProduct,
  FinancialService,
  GeneralSettings,
  HomepageCmsState,
  HomepageContent,
  HomepageRevision,
  HomepageSectionKey,
  MediaAsset,
  NavDropdownItem,
  NavigationConfig,
  SeoMeta,
} from "./types";

declare global {
  var __chcDbReadyPromise: Promise<void> | undefined;
}

export function formatDisplayDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDisplayDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function extractHomepageSectionSlice(
  content: HomepageContent,
  key: HomepageSectionKey
): Record<string, unknown> {
  switch (key) {
    case "hero":
      return {
        heroEyebrow: content.heroEyebrow,
        heroTitle: content.heroTitle,
        heroDescription: content.heroDescription,
        heroPrimaryCtaLabel: content.heroPrimaryCtaLabel,
        heroPrimaryCtaHref: content.heroPrimaryCtaHref,
        heroSecondaryCtaLabel: content.heroSecondaryCtaLabel,
        heroSecondaryCtaHref: content.heroSecondaryCtaHref,
        heroArtworkImage: content.heroArtworkImage,
        seo: content.seo,
        updatedAt: content.updatedAt,
      };
    case "services":
      return {
        servicesHeading: content.servicesHeading,
        servicesSubheading: content.servicesSubheading,
      };
    case "featuredProducts":
      return {
        featuredProductsHeading: content.featuredProductsHeading,
      };
    case "creditServices":
      return {
        creditServiceHeading: content.creditServiceHeading,
        creditServiceSubheading: content.creditServiceSubheading,
      };
    case "banners":
      return {};
    case "calculator":
      return {
        calculatorHeading: content.calculatorHeading,
        calculatorSubheading: content.calculatorSubheading,
      };
    case "partners":
      return {
        partnerHeading: content.partnerHeading,
        partnerNote: content.partnerNote,
      };
    case "trust":
      return {
        trustHeading: content.trustHeading,
        trustPillars: content.trustPillars,
      };
    case "faqs":
      return {
        faqs: content.faqs,
      };
    case "ctaBand":
      return {
        ctaBandEyebrow: content.ctaBandEyebrow,
        ctaBandTitle: content.ctaBandTitle,
        ctaBandDescription: content.ctaBandDescription,
        ctaBandPrimaryLabel: content.ctaBandPrimaryLabel,
        ctaBandPrimaryHref: content.ctaBandPrimaryHref,
        footerSummary: content.footerSummary,
      };
  }
}

export function assembleHomepageContent(
  rows: {
    sectionKey: string;
    displayOrder: number;
    visible: boolean;
    draftContentJson: string;
    publishedContentJson: string;
    draftMetaTitle: string;
    draftMetaDescription: string;
    publishedMetaTitle: string;
    publishedMetaDescription: string;
    updatedAt: Date;
  }[],
  mode: "draft" | "published"
): HomepageContent {
  const base = createSeedHomepageContent();
  if (rows.length === 0) return base;

  const sorted = [...rows].sort((a, b) => a.displayOrder - b.displayOrder);
  const merged = structuredClone(base) as unknown as Record<string, unknown>;
  const sectionOrder: HomepageSectionKey[] = [];
  const visibleSections: Record<string, boolean> = { ...base.visibleSections };

  for (const row of sorted) {
    const key = row.sectionKey as HomepageSectionKey;
    sectionOrder.push(key);
    visibleSections[key] = row.visible;
    const jsonRaw = mode === "draft" ? row.draftContentJson : row.publishedContentJson;
    try {
      const slice = JSON.parse(jsonRaw) as Record<string, unknown>;
      Object.assign(merged, slice);
    } catch {
      // Keep default slice on malformed JSON
    }
    if (key === "hero") {
      const metaTitle = mode === "draft" ? row.draftMetaTitle : row.publishedMetaTitle;
      const metaDescription =
        mode === "draft" ? row.draftMetaDescription : row.publishedMetaDescription;
      if (metaTitle || metaDescription) {
        const currentSeo = (merged.seo as SeoMeta) ?? base.seo;
        merged.seo = {
          ...currentSeo,
          metaTitle: metaTitle || currentSeo.metaTitle,
          metaDescription: metaDescription || currentSeo.metaDescription,
        };
      }
      merged.updatedAt = formatDisplayDateTime(row.updatedAt);
    }
  }

  merged.sectionOrder = sectionOrder;
  merged.visibleSections = visibleSections;
  return merged as unknown as HomepageContent;
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (globalThis.__chcDbReadyPromise) {
    return globalThis.__chcDbReadyPromise;
  }
  const initPromise = (async () => {
    // 1. Ensure WebsiteSetting exists
    const existingSettings = await prisma.websiteSetting.findUnique({
      where: { id: "default" },
    });
    if (!existingSettings) {
      const s = createSeedSettings();
      await prisma.websiteSetting.create({
        data: {
          id: "default",
          websiteName: s.websiteName,
          tagline: s.tagline,
          logoUrl: s.logoUrl,
          faviconUrl: s.faviconUrl,
          businessAddress: s.businessAddress,
          contactNumber: s.contactNumber,
          whatsappNumber: s.whatsappNumber,
          supportEmail: s.supportEmail,
          businessHours: s.businessHours,
          linkedinUrl: s.socialLinks.linkedin,
          twitterUrl: s.socialLinks.twitter,
          instagramUrl: s.socialLinks.instagram,
          footerCopyright: s.footerCopyright,
          brandPrimaryColor: s.brandPrimaryColor,
          darkSurfaceColor: s.darkSurfaceColor,
        },
      });
    }

    // 2. Ensure HomepageSection rows exist
    const sectionCount = await prisma.homepageSection.count();
    if (sectionCount === 0) {
      const hp = createSeedHomepageContent();
      for (let i = 0; i < hp.sectionOrder.length; i++) {
        const key = hp.sectionOrder[i];
        const sliceJson = JSON.stringify(extractHomepageSectionSlice(hp, key));
        await prisma.homepageSection.create({
          data: {
            sectionKey: key,
            displayOrder: i + 1,
            visible: hp.visibleSections[key] ?? true,
            draftContentJson: sliceJson,
            publishedContentJson: sliceJson,
            draftMetaTitle: key === "hero" ? hp.seo.metaTitle : "",
            draftMetaDescription: key === "hero" ? hp.seo.metaDescription : "",
            publishedMetaTitle: key === "hero" ? hp.seo.metaTitle : "",
            publishedMetaDescription: key === "hero" ? hp.seo.metaDescription : "",
            publishedAt: new Date(),
          },
        });
      }
      await prisma.homepageRevision.create({
        data: {
          id: "REV-1001",
          actor: "System Initialization",
          summary: "Initial V1 published homepage snapshot",
          snapshotJson: JSON.stringify(hp),
        },
      });

      // Seed normalized FAQs cleanly alongside homepage
      const faqCount = await prisma.fAQ.count();
      if (faqCount === 0) {
        for (let i = 0; i < hp.faqs.length; i++) {
          await prisma.fAQ.create({
            data: {
              category: "General",
              question: hp.faqs[i].q,
              answer: hp.faqs[i].a,
              displayOrder: i + 1,
              active: true,
            },
          });
        }
      }
    }

    // 3. Ensure baseline financial services (website catalog)
    const serviceCount = await prisma.service.count();
    if (serviceCount === 0) {
      const seedServices = createSeedServices();
      for (const srv of seedServices) {
        await prisma.service.create({
          data: {
            id: srv.id,
            name: srv.name,
            category: srv.category,
            slug: srv.slug,
            icon: srv.icon,
            featuredImage: srv.featuredImage,
            shortDescription: srv.shortDescription,
            detailedDescription: srv.detailedDescription,
            benefitsJson: JSON.stringify(srv.benefits),
            eligibilityInfo: srv.eligibilityInfo,
            requiredDocumentsJson: JSON.stringify(srv.requiredDocuments),
            faqsJson: JSON.stringify(srv.faqs),
            ctaLabel: srv.ctaLabel,
            ctaDestination: srv.ctaDestination,
            displayOrder: srv.displayOrder,
            active: srv.active,
            metaTitle: srv.seo.metaTitle,
            metaDescription: srv.seo.metaDescription,
            canonicalUrl: srv.seo.canonicalUrl,
            ogImage: srv.seo.ogImage,
            noIndex: srv.seo.noIndex,
          },
        });
      }
    }

    // 4. Ensure baseline informational products
    const productCount = await prisma.financialProduct.count();
    if (productCount === 0) {
      const seedProducts = createSeedProducts();
      for (const prod of seedProducts) {
        await prisma.financialProduct.create({
          data: {
            id: prod.id,
            name: prod.name,
            category: prod.category,
            lenderName: prod.lenderName,
            lenderLogo: prod.lenderLogo,
            productImage: prod.productImage,
            description: prod.description,
            interestRateOrApr: prod.interestRateOrApr,
            fees: prod.fees,
            eligibilityInfo: prod.eligibilityInfo,
            termsAndConditions: prod.termsAndConditions,
            ctaLabel: prod.ctaLabel,
            externalUrl: prod.externalUrl,
            featured: prod.featured,
            active: prod.active,
            displayOrder: prod.displayOrder,
          },
        });
      }
    }

    // 5. Ensure baseline banners
    const bannerCount = await prisma.banner.count();
    if (bannerCount === 0) {
      const seedBanners = createSeedBanners();
      for (const b of seedBanners) {
        await prisma.banner.create({
          data: {
            id: b.id,
            eyebrow: b.eyebrow,
            title: b.title,
            description: b.description,
            desktopImage: b.desktopImage,
            mobileImage: b.mobileImage,
            ctaLabel: b.ctaLabel,
            destinationUrl: b.destinationUrl,
            highlightsJson: JSON.stringify(b.highlights),
            displayOrder: b.displayOrder,
            active: b.active,
          },
        });
      }
    }

    // 6. Ensure baseline CMS pages
    const pageCount = await prisma.page.count();
    if (pageCount === 0) {
      const seedPages = createSeedPages();
      for (const p of seedPages) {
        await prisma.page.create({
          data: {
            id: p.id,
            title: p.title,
            slug: p.slug,
            pageType: p.pageType,
            summary: p.summary,
            contentHtml: sanitizeRichHtml(p.contentHtml),
            status: p.status,
            metaTitle: p.seo.metaTitle,
            metaDescription: p.seo.metaDescription,
            canonicalUrl: p.seo.canonicalUrl,
            ogImage: p.seo.ogImage,
            noIndex: p.seo.noIndex,
          },
        });
      }
    }

    // 7. Ensure baseline NavigationItem rows
    const navCount = await prisma.navigationItem.count();
    if (navCount === 0) {
      const nav = createSeedNavigation();
      await replaceNavigationInDb(nav);
    }

    // 8. Ensure baseline MediaAsset rows
    const mediaCount = await prisma.mediaAsset.count();
    if (mediaCount === 0) {
      const seedMedia = createSeedMedia();
      for (const m of seedMedia) {
        await prisma.mediaAsset.create({
          data: {
            id: m.id,
            url: m.url,
            filename: m.filename,
            altText: m.altText,
            mimeType: m.mimeType,
            sizeBytes: m.sizeBytes,
            uploadedBy: m.uploadedBy,
          },
        });
      }
    }

    // 9. Optional env-based initial Super Admin bootstrap ONLY (no hardcoded passwords!)
    const adminCount = await prisma.adminUser.count();
    if (adminCount === 0) {
      const bootstrapAdmins = createSeedStaffUsers();
      for (const admin of bootstrapAdmins) {
        await prisma.adminUser.create({
          data: {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            passwordHash: admin.passwordHash,
            role: admin.role,
            active: admin.active,
            mfaEnabled: false,
          },
        });
      }
    }
  })().catch((err) => {
    globalThis.__chcDbReadyPromise = undefined;
    throw err;
  });

  globalThis.__chcDbReadyPromise = initPromise;
  return initPromise;
}

export async function replaceNavigationInDb(
  nav: NavigationConfig,
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<void> {
  await tx.navigationItem.deleteMany({});
  for (const menu of nav.headerMenus) {
    await tx.navigationItem.create({
      data: {
        location: "HEADER_MENU",
        itemKey: menu.id,
        label: menu.label,
        href: menu.href,
        childrenJson: JSON.stringify(menu.items ?? []),
        visible: menu.visible,
        displayOrder: menu.order,
      },
    });
  }
  for (let i = 0; i < nav.footerColumns.length; i++) {
    const col = nav.footerColumns[i];
    await tx.navigationItem.create({
      data: {
        location: "FOOTER_COLUMN",
        itemKey: col.id,
        label: col.title,
        href: "/",
        childrenJson: JSON.stringify(col.links ?? []),
        visible: true,
        displayOrder: i + 1,
      },
    });
  }
  for (let i = 0; i < nav.mobileLinks.length; i++) {
    const link = nav.mobileLinks[i];
    await tx.navigationItem.create({
      data: {
        location: "MOBILE_LINK",
        itemKey: `mob_${i}_${link.href}`,
        label: link.label,
        href: link.href,
        childrenJson: "[]",
        visible: link.visible,
        displayOrder: i + 1,
      },
    });
  }
}

export async function readNavigationFromDb(): Promise<NavigationConfig> {
  await ensureDatabaseReady();
  const rows = await prisma.navigationItem.findMany({
    orderBy: { displayOrder: "asc" },
  });

  const headerMenus = rows
    .filter((r) => r.location === "HEADER_MENU")
    .map((r) => ({
      id: r.itemKey,
      label: r.label,
      href: r.href,
      visible: r.visible,
      order: r.displayOrder,
      items: parseJsonSafe<NavDropdownItem[]>(r.childrenJson, []),
    }));

  const footerColumns = rows
    .filter((r) => r.location === "FOOTER_COLUMN")
    .map((r) => ({
      id: r.itemKey,
      title: r.label,
      links: parseJsonSafe<{ label: string; href: string; visible: boolean }[]>(
        r.childrenJson,
        []
      ),
    }));

  const mobileLinks = rows
    .filter((r) => r.location === "MOBILE_LINK")
    .map((r) => ({
      label: r.label,
      href: r.href,
      visible: r.visible,
    }));

  if (headerMenus.length === 0 && footerColumns.length === 0) {
    return createSeedNavigation();
  }

  return { headerMenus, footerColumns, mobileLinks };
}

export async function readSettingsFromDb(): Promise<GeneralSettings> {
  await ensureDatabaseReady();
  const row = await prisma.websiteSetting.findUnique({ where: { id: "default" } });
  if (!row) return createSeedSettings();
  return {
    websiteName: row.websiteName,
    tagline: row.tagline,
    logoUrl: row.logoUrl,
    faviconUrl: row.faviconUrl,
    businessAddress: row.businessAddress,
    contactNumber: row.contactNumber,
    whatsappNumber: row.whatsappNumber,
    supportEmail: row.supportEmail,
    businessHours: row.businessHours,
    socialLinks: {
      linkedin: row.linkedinUrl,
      twitter: row.twitterUrl,
      instagram: row.instagramUrl,
    },
    footerCopyright: row.footerCopyright,
    brandPrimaryColor: row.brandPrimaryColor,
    darkSurfaceColor: row.darkSurfaceColor,
  };
}

export async function readServicesFromDb(onlyActive = false): Promise<FinancialService[]> {
  await ensureDatabaseReady();
  const rows = await prisma.service.findMany({
    where: onlyActive ? { active: true } : undefined,
    orderBy: { displayOrder: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category as FinancialService["category"],
    slug: r.slug,
    icon: r.icon as FinancialService["icon"],
    featuredImage: r.featuredImage,
    shortDescription: r.shortDescription,
    detailedDescription: r.detailedDescription,
    benefits: parseJsonSafe<string[]>(r.benefitsJson, []),
    eligibilityInfo: r.eligibilityInfo,
    requiredDocuments: parseJsonSafe<string[]>(r.requiredDocumentsJson, []),
    faqs: parseJsonSafe<{ q: string; a: string }[]>(r.faqsJson, []),
    ctaLabel: r.ctaLabel,
    ctaDestination: r.ctaDestination,
    displayOrder: r.displayOrder,
    active: r.active,
    seo: {
      metaTitle: r.metaTitle,
      metaDescription: r.metaDescription,
      canonicalUrl: r.canonicalUrl,
      ogImage: r.ogImage,
      noIndex: r.noIndex,
    },
    updatedAt: formatDisplayDate(r.updatedAt),
  }));
}

export async function readProductsFromDb(onlyActive = false): Promise<FinancialProduct[]> {
  await ensureDatabaseReady();
  const rows = await prisma.financialProduct.findMany({
    where: onlyActive ? { active: true } : undefined,
    orderBy: { displayOrder: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category as FinancialProduct["category"],
    lenderName: r.lenderName,
    lenderLogo: r.lenderLogo,
    productImage: r.productImage,
    description: r.description,
    interestRateOrApr: r.interestRateOrApr,
    fees: r.fees,
    eligibilityInfo: r.eligibilityInfo,
    termsAndConditions: r.termsAndConditions,
    ctaLabel: r.ctaLabel,
    externalUrl: r.externalUrl,
    featured: r.featured,
    active: r.active,
    displayOrder: r.displayOrder,
    updatedAt: formatDisplayDate(r.updatedAt),
  }));
}

export async function readBannersFromDb(onlyActive = false): Promise<BannerItem[]> {
  await ensureDatabaseReady();
  const rows = await prisma.banner.findMany({
    where: onlyActive ? { active: true } : undefined,
    orderBy: { displayOrder: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    eyebrow: r.eyebrow,
    title: r.title,
    description: r.description,
    desktopImage: r.desktopImage,
    mobileImage: r.mobileImage,
    ctaLabel: r.ctaLabel,
    destinationUrl: r.destinationUrl,
    highlights: parseJsonSafe<string[]>(r.highlightsJson, []),
    displayOrder: r.displayOrder,
    active: r.active,
    updatedAt: formatDisplayDate(r.updatedAt),
  }));
}

export async function readPagesFromDb(onlyPublished = false): Promise<CmsPage[]> {
  await ensureDatabaseReady();
  const rows = await prisma.page.findMany({
    where: onlyPublished ? { status: "published" } : undefined,
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    pageType: r.pageType as CmsPage["pageType"],
    summary: r.summary,
    contentHtml: r.contentHtml,
    status: r.status as CmsPage["status"],
    seo: {
      metaTitle: r.metaTitle,
      metaDescription: r.metaDescription,
      canonicalUrl: r.canonicalUrl,
      ogImage: r.ogImage,
      noIndex: r.noIndex,
    },
    updatedAt: formatDisplayDate(r.updatedAt),
  }));
}

export async function readMediaFromDb(): Promise<MediaAsset[]> {
  await ensureDatabaseReady();
  const rows = await prisma.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    url: r.url,
    filename: r.filename,
    altText: r.altText,
    mimeType: r.mimeType,
    sizeBytes: r.sizeBytes,
    uploadedBy: r.uploadedBy,
    createdAt: formatDisplayDate(r.createdAt),
  }));
}

export async function readHomepageStateFromDb(): Promise<HomepageCmsState> {
  await ensureDatabaseReady();
  const sections = await prisma.homepageSection.findMany({
    orderBy: { displayOrder: "asc" },
  });
  const revs = await prisma.homepageRevision.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const draft = assembleHomepageContent(sections, "draft");
  const published = assembleHomepageContent(sections, "published");
  const revisions: HomepageRevision[] = revs.map((r) => ({
    id: r.id,
    savedAt: formatDisplayDateTime(r.createdAt),
    actor: r.actor,
    summary: r.summary,
    snapshot: parseJsonSafe<HomepageContent>(r.snapshotJson, published),
  }));

  return { draft, published, revisions };
}

export async function saveHomepageDraftToDb(draft: HomepageContent): Promise<void> {
  await ensureDatabaseReady();
  const order = draft.sectionOrder ?? createSeedHomepageContent().sectionOrder;
  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < order.length; i++) {
      const key = order[i];
      const sliceJson = JSON.stringify(extractHomepageSectionSlice(draft, key));
      await tx.homepageSection.upsert({
        where: { sectionKey: key },
        create: {
          sectionKey: key,
          displayOrder: i + 1,
          visible: draft.visibleSections?.[key] ?? true,
          draftContentJson: sliceJson,
          publishedContentJson: sliceJson,
          draftMetaTitle: key === "hero" ? draft.seo?.metaTitle ?? "" : "",
          draftMetaDescription: key === "hero" ? draft.seo?.metaDescription ?? "" : "",
          publishedMetaTitle: "",
          publishedMetaDescription: "",
        },
        update: {
          displayOrder: i + 1,
          visible: draft.visibleSections?.[key] ?? true,
          draftContentJson: sliceJson,
          draftMetaTitle: key === "hero" ? draft.seo?.metaTitle ?? "" : undefined,
          draftMetaDescription: key === "hero" ? draft.seo?.metaDescription ?? "" : undefined,
        },
      });
    }
  });
}

export async function publishHomepageContentToDb(
  content: HomepageContent,
  actor: string,
  summary: string
): Promise<void> {
  await ensureDatabaseReady();
  const order = content.sectionOrder ?? createSeedHomepageContent().sectionOrder;
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < order.length; i++) {
      const key = order[i];
      const sliceJson = JSON.stringify(extractHomepageSectionSlice(content, key));
      await tx.homepageSection.upsert({
        where: { sectionKey: key },
        create: {
          sectionKey: key,
          displayOrder: i + 1,
          visible: content.visibleSections?.[key] ?? true,
          draftContentJson: sliceJson,
          publishedContentJson: sliceJson,
          draftMetaTitle: key === "hero" ? content.seo?.metaTitle ?? "" : "",
          draftMetaDescription: key === "hero" ? content.seo?.metaDescription ?? "" : "",
          publishedMetaTitle: key === "hero" ? content.seo?.metaTitle ?? "" : "",
          publishedMetaDescription: key === "hero" ? content.seo?.metaDescription ?? "" : "",
          publishedAt: now,
        },
        update: {
          displayOrder: i + 1,
          visible: content.visibleSections?.[key] ?? true,
          draftContentJson: sliceJson,
          publishedContentJson: sliceJson,
          draftMetaTitle: key === "hero" ? content.seo?.metaTitle ?? "" : undefined,
          draftMetaDescription: key === "hero" ? content.seo?.metaDescription ?? "" : undefined,
          publishedMetaTitle: key === "hero" ? content.seo?.metaTitle ?? "" : undefined,
          publishedMetaDescription: key === "hero" ? content.seo?.metaDescription ?? "" : undefined,
          publishedAt: now,
        },
      });
    }

    await tx.homepageRevision.create({
      data: {
        id: `REV-${crypto.randomInt(1000, 9999)}-${crypto.randomBytes(2).toString("hex")}`,
        actor,
        summary,
        snapshotJson: JSON.stringify(content),
      },
    });
  });
}

export async function readEnquiriesFromDb(): Promise<EnquiryRecord[]> {
  await ensureDatabaseReady();
  const rows = await prisma.enquiry.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    referenceNo: r.referenceNo,
    fullName: r.fullName,
    mobileNo: r.mobileNo,
    email: r.email,
    city: r.city,
    interestedService: r.interestedService,
    message: r.message,
    consent: r.consent,
    source: r.sourcePage,
    referrer: r.referrer,
    utmSource: r.utmSource,
    utmMedium: r.utmMedium,
    utmCampaign: r.utmCampaign,
    status: r.status as EnquiryStatus,
    followUpDate: r.followUpDate,
    internalNotes: r.internalNotes,
    assignedStaff: r.assignedStaff,
    createdAt: formatDisplayDate(r.createdAt),
    createdAtIso: r.createdAt.toISOString(),
    updatedAt: formatDisplayDate(r.updatedAt),
  }));
}

export async function readCustomersFromDb(): Promise<CustomerRecord[]> {
  await ensureDatabaseReady();
  const rows = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    mobileNo: r.mobileNo ?? "",
    emailId: r.emailId ?? "",
    emailVerified: r.emailVerified,
    mobileVerified: r.mobileVerified,
    authProvider: r.authProvider,
    city: r.city,
    employmentType: r.employmentType as CustomerRecord["employmentType"],
    registeredAt: formatDisplayDate(r.registeredAt),
    source: r.source as CustomerRecord["source"],
    status: r.status as CustomerRecord["status"],
  }));
}

export async function readAuditLogsFromDb(limit = 300): Promise<AuditLogEntry[]> {
  await ensureDatabaseReady();
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map((r) => ({
    id: r.id,
    actor: r.actor,
    entityType: r.entityType as AuditLogEntry["entityType"],
    entityId: r.entityId,
    action: r.action,
    summary: r.summary,
    timestamp: formatDisplayDateTime(r.createdAt),
  }));
}

export async function writeAuditLog(params: {
  actor: string;
  adminUserId?: string | null;
  entityType: AuditLogEntry["entityType"] | string;
  entityId: string;
  action: string;
  summary: string;
  ipAddress?: string;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actor: params.actor,
      adminUserId: params.adminUserId ?? null,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      summary: params.summary,
      ipAddress: params.ipAddress ?? null,
    },
  });
}

export function generatePrefixId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}
