import { ok, requireAdminFromCookies } from "@/lib/auth";
import {
  formatDisplayDate,
  formatDisplayDateTime,
  readAuditLogsFromDb,
  readBannersFromDb,
  readCustomersFromDb,
  readEnquiriesFromDb,
  readHomepageStateFromDb,
  readMediaFromDb,
  readNavigationFromDb,
  readPagesFromDb,
  readProductsFromDb,
  readServicesFromDb,
  readSettingsFromDb,
} from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdminFromCookies(undefined, { allowWithoutMfa: true });
  if (!guard.ok) return guard.response;

  if (!guard.session.mfaEnabled) {
    return ok({
      mfaEnrollmentRequired: true,
      admin: {
        role: guard.session.role,
        staffRole: guard.session.staffRole,
        staffId: guard.session.adminUserId,
        email: guard.session.email,
        displayName: guard.session.displayName,
        mfaEnabled: false,
      },
      metrics: {
        totalEnquiries: 0,
        newEnquiries: 0,
        contactedEnquiries: 0,
        followUpEnquiries: 0,
        convertedEnquiries: 0,
        closedEnquiries: 0,
        registeredCustomers: 0,
        activeServices: 0,
        totalServices: 0,
        activeProducts: 0,
        publishedPages: 0,
        publishedBlogs: 0,
        openTickets: 0,
      },
      analytics: { enquiriesByService: [], enquiriesBySource: [] },
      enquiries: [],
      recentEnquiries: [],
      upcomingFollowUps: [],
      customers: [],
      services: [],
      products: [],
      banks: [],
      banners: [],
      pages: [],
      blogs: [],
      faqs: [],
      media: [],
      navigation: { headerMenus: [], footerColumns: [], mobileLinks: [] },
      settings: {
        websiteName: "Credit Help Center",
        tagline: "",
        logoUrl: "/credit-help-center-logo.jpg",
        faviconUrl: "/icon.jpg",
        businessAddress: "",
        contactNumber: "",
        whatsappNumber: "",
        supportEmail: "",
        businessHours: "",
        socialLinks: { linkedin: "", twitter: "", instagram: "" },
        footerCopyright: "",
        brandPrimaryColor: "#0968D5",
        darkSurfaceColor: "#11141C",
      },
      cmsHomepage: { draft: null, published: null, revisions: [] },
      staffUsers: [],
      tickets: [],
      auditLogs: [],
    });
  }

  const isSuperAdmin = guard.session.staffRole === "SUPER_ADMIN";

  const [
    enquiries,
    customers,
    services,
    products,
    banks,
    banners,
    pages,
    blogs,
    faqs,
    media,
    navigation,
    settings,
    cmsHomepage,
    supportRows,
    staffRows,
    auditLogs,
  ] = await Promise.all([
    readEnquiriesFromDb(),
    readCustomersFromDb(),
    readServicesFromDb(false),
    readProductsFromDb(false),
    prisma.bankDirectory.findMany({ orderBy: { displayOrder: "asc" } }),
    readBannersFromDb(false),
    readPagesFromDb(false),
    prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.fAQ.findMany({ orderBy: { displayOrder: "asc" } }),
    readMediaFromDb(),
    readNavigationFromDb(),
    readSettingsFromDb(),
    readHomepageStateFromDb(),
    prisma.supportRequest.findMany({ orderBy: { createdAt: "desc" } }),
    isSuperAdmin ? prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } }) : Promise.resolve([]),
    isSuperAdmin ? readAuditLogsFromDb(200) : Promise.resolve([]),
  ]);

  const totalEnquiries = enquiries.length;
  const newEnquiries = enquiries.filter((e) => e.status === "New").length;
  const contactedEnquiries = enquiries.filter(
    (e) => e.status === "Contacted" || e.status === "Interested"
  ).length;
  const followUpEnquiries = enquiries.filter((e) => e.status === "Follow-up").length;
  const convertedEnquiries = enquiries.filter((e) => e.status === "Converted").length;
  const closedEnquiries = enquiries.filter((e) => e.status === "Closed").length;
  const upcomingFollowUps = enquiries.filter((e) => Boolean(e.followUpDate)).slice(0, 6);

  const serviceCounts: Record<string, number> = {};
  const sourceCounts: Record<string, number> = {};
  for (const e of enquiries) {
    const srv = e.interestedService || "General";
    serviceCounts[srv] = (serviceCounts[srv] ?? 0) + 1;
    const src = e.source || "Website";
    sourceCounts[src] = (sourceCounts[src] ?? 0) + 1;
  }

  const tickets = supportRows.map((t) => ({
    ticketId: t.ticketId,
    category: t.category,
    subject: t.subject,
    message: t.message,
    status: t.status as "Open" | "In Review" | "Resolved",
    adminReply: t.adminReply || undefined,
    updatedAt: formatDisplayDate(t.updatedAt),
    createdAt: formatDisplayDate(t.createdAt),
  }));

  return ok({
    admin: {
      role: guard.session.role,
      staffRole: guard.session.staffRole,
      staffId: guard.session.adminUserId,
      email: guard.session.email,
      displayName: guard.session.displayName,
      mfaEnabled: guard.session.mfaEnabled,
    },
    metrics: {
      totalEnquiries,
      newEnquiries,
      contactedEnquiries,
      followUpEnquiries,
      convertedEnquiries,
      closedEnquiries,
      registeredCustomers: customers.length,
      activeServices: services.filter((s) => s.active).length,
      totalServices: services.length,
      activeProducts: products.filter((p) => p.active).length,
      publishedPages: pages.filter((p) => p.status === "published").length,
      publishedBlogs: blogs.filter((b) => b.status === "published").length,
      openTickets: tickets.filter((t) => t.status !== "Resolved").length,
    },
    analytics: {
      enquiriesByService: Object.entries(serviceCounts).map(([label, count]) => ({ label, count })),
      enquiriesBySource: Object.entries(sourceCounts).map(([label, count]) => ({ label, count })),
    },
    enquiries,
    recentEnquiries: enquiries.slice(0, 6),
    upcomingFollowUps,
    customers,
    services,
    products,
    banks: banks.map((b) => ({ ...b, updatedAt: formatDisplayDate(b.updatedAt) })),
    banners,
    pages,
    blogs: blogs.map((b) => ({
      id: b.id,
      title: b.title,
      slug: b.slug,
      featuredImage: b.featuredImage,
      author: b.author,
      category: b.category,
      excerpt: b.excerpt,
      contentHtml: b.contentHtml,
      status: b.status as "draft" | "published",
      publishedAt: b.publishedAt ? formatDisplayDate(b.publishedAt) : "",
      seo: {
        metaTitle: b.metaTitle,
        metaDescription: b.metaDescription,
        canonicalUrl: b.canonicalUrl,
        ogImage: b.ogImage,
        noIndex: b.noIndex,
      },
      updatedAt: formatDisplayDate(b.updatedAt),
    })),
    faqs: faqs.map((f) => ({ ...f, updatedAt: formatDisplayDate(f.updatedAt) })),
    media,
    navigation,
    settings,
    cmsHomepage,
    staffUsers: isSuperAdmin
      ? staffRows.map((s) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          role: s.role,
          active: s.active,
          mfaEnabled: s.mfaEnabled,
          lastLoginAt: s.lastLoginAt ? formatDisplayDateTime(s.lastLoginAt) : "Never",
          createdAt: formatDisplayDate(s.createdAt),
        }))
      : [],
    tickets,
    auditLogs: isSuperAdmin ? auditLogs : [],
  });
}
