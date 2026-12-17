import { ok, requireAdminFromCookies } from "@/lib/auth";
import {
  formatDisplayDate,
  formatDisplayDateTime,
  readAuditLogsFromDb,
  readBannersFromDb,
  readHomepageStateFromDb,
  readMediaFromDb,
  readNavigationFromDb,
  readPagesFromDb,
  readProductsFromDb,
  readServicesFromDb,
  readSettingsFromDb,
} from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import {
  buildCustomerWhereScope,
  buildEnquiryWhereScope,
  buildSupportWhereScope,
  ensureRbacSeeded,
} from "@/lib/rbac";

export async function GET() {
  const guard = await requireAdminFromCookies(undefined, { allowWithoutMfa: true });
  if (!guard.ok) return guard.response;

  const s = guard.session;
  const adminMeta = {
    role: s.role,
    staffRole: s.staffRole,
    isSuperAdmin: s.isSuperAdmin,
    primaryRoleCode: s.primaryRoleCode,
    roleCodes: s.roleCodes,
    roleNames: s.roleNames,
    permissions: s.permissions,
    enquiryScope: s.enquiryScope,
    customerScope: s.customerScope,
    supportScope: s.supportScope,
    employeeId: s.employeeId,
    department: s.department,
    legacyRoleNotice: s.legacyRoleNotice,
    staffId: s.adminUserId,
    email: s.email,
    displayName: s.displayName,
    mfaEnabled: s.mfaEnabled,
  };

  if (!s.mfaEnabled) {
    return ok({
      mfaEnrollmentRequired: true,
      admin: adminMeta,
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
      roles: [],
      allPermissions: [],
      tickets: [],
      auditLogs: [],
    });
  }

  await ensureRbacSeeded();

  const has = (perm: string) => s.isSuperAdmin || s.permissions.includes(perm);
  const canViewEnquiries = has("enquiries.view") && s.enquiryScope !== "NONE";
  const canViewCustomers = has("customers.view") && s.customerScope !== "NONE";
  const canViewSupport = has("support.view") && s.supportScope !== "NONE";
  const canViewServices = has("services.create") || has("services.edit") || has("services.publish");
  const canViewProducts =
    has("products.view") || has("products.create") || has("products.edit") || has("products.publish");
  const canViewBanks =
    has("banks.view") || has("banks.create") || has("banks.edit") || has("banks.publish");
  const canViewBanners = has("banners.edit") || has("banners.publish");
  const canViewPages = has("pages.edit") || has("pages.publish");
  const canViewBlogs = has("blogs.create") || has("blogs.edit") || has("blogs.publish");
  const canViewFaqs = has("faqs.edit") || has("faqs.publish");
  const canViewMedia = has("media.upload") || has("media.delete");
  const canViewNav = has("navigation.edit");
  const canViewHomepage =
    has("homepage.edit") || has("homepage.publish") || has("homepage.rollback");
  const canViewStaff = has("staff.view") || has("staff.manage") || has("enquiries.assign") || has("support.assign");
  const canViewRoles = has("roles.manage") || has("staff.manage");
  const canViewAudit = has("audit.view");

  const enquiryWhere = buildEnquiryWhereScope(s.adminUserId, s.enquiryScope);
  const customerWhere = buildCustomerWhereScope(
    s.adminUserId,
    s.customerScope,
    s.enquiryScope,
    s.supportScope
  );
  const supportWhere = buildSupportWhereScope(s.adminUserId, s.supportScope);

  const [
    enquiryRows,
    customerRows,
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
    roleRows,
    permissionRows,
    auditLogs,
  ] = await Promise.all([
    canViewEnquiries
      ? prisma.enquiry.findMany({ where: enquiryWhere, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
    canViewCustomers
      ? prisma.customer.findMany({
          where: customerWhere,
          orderBy: { createdAt: "desc" },
          include: {
            _count: { select: { enquiries: true, supportRequests: true } },
          },
        })
      : Promise.resolve([]),
    canViewServices ? readServicesFromDb(false) : Promise.resolve([]),
    canViewProducts ? readProductsFromDb(false) : Promise.resolve([]),
    canViewBanks
      ? prisma.bankDirectory.findMany({ orderBy: { displayOrder: "asc" } })
      : Promise.resolve([]),
    canViewBanners ? readBannersFromDb(false) : Promise.resolve([]),
    canViewPages ? readPagesFromDb(false) : Promise.resolve([]),
    canViewBlogs
      ? prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } })
      : Promise.resolve([]),
    canViewFaqs
      ? prisma.fAQ.findMany({ orderBy: { displayOrder: "asc" } })
      : Promise.resolve([]),
    canViewMedia || canViewHomepage || canViewBlogs || canViewBanners || canViewServices
      ? readMediaFromDb()
      : Promise.resolve([]),
    canViewNav
      ? readNavigationFromDb()
      : Promise.resolve({ headerMenus: [], footerColumns: [], mobileLinks: [] }),
    readSettingsFromDb(),
    canViewHomepage
      ? readHomepageStateFromDb()
      : Promise.resolve({ draft: null, published: null, revisions: [] }),
    canViewSupport
      ? prisma.supportRequest.findMany({ where: supportWhere, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
    canViewStaff
      ? prisma.adminUser.findMany({
          orderBy: { createdAt: "asc" },
          include: {
            reportingManager: { select: { id: true, name: true } },
            userRoles: { include: { role: { select: { id: true, code: true, name: true } } } },
            _count: { select: { enquiries: true, assignedTickets: true } },
          },
        })
      : Promise.resolve([]),
    canViewRoles
      ? prisma.role.findMany({
          orderBy: [{ isProtected: "desc" }, { isSystem: "desc" }, { name: "asc" }],
          include: {
            permissions: { include: { permission: true } },
            _count: { select: { userRoles: true } },
          },
        })
      : Promise.resolve([]),
    canViewRoles
      ? prisma.permission.findMany({ orderBy: [{ module: "asc" }, { action: "asc" }] })
      : Promise.resolve([]),
    canViewAudit ? readAuditLogsFromDb(200) : Promise.resolve([]),
  ]);

  const enquiries = enquiryRows.map((e) => ({
    id: e.id,
    referenceNo: e.referenceNo,
    fullName: e.fullName,
    mobileNo: e.mobileNo,
    email: e.email,
    city: e.city,
    panNumber: e.panNumber,
    aadhaarNumber: e.aadhaarNumber,
    interestedService: e.interestedService,
    message: e.message,
    consent: e.consent,
    source: e.sourcePage,
    referrer: e.referrer,
    utmSource: e.utmSource,
    utmMedium: e.utmMedium,
    utmCampaign: e.utmCampaign,
    status: e.status,
    followUpDate: e.followUpDate,
    internalNotes: e.internalNotes,
    assignedStaffId: e.assignedStaffId ?? "",
    assignedStaff: e.assignedStaff,
    createdAt: formatDisplayDate(e.createdAt),
    createdAtIso: e.createdAt.toISOString(),
    updatedAt: formatDisplayDate(e.updatedAt),
  }));

  const supportOnlyCustomerView =
    !s.isSuperAdmin &&
    s.customerScope === "ASSIGNED" &&
    s.enquiryScope === "NONE" &&
    s.supportScope !== "NONE";

  const customers = customerRows.map((c) => ({
    id: c.id,
    fullName: c.fullName,
    mobileNo: c.mobileNo ?? "",
    mobileVerified: c.mobileVerified,
    emailId: c.emailId ?? "",
    emailVerified: c.emailVerified,
    authProvider: supportOnlyCustomerView ? "" : c.authProvider,
    city: c.city,
    source: supportOnlyCustomerView ? "" : c.source,
    status: c.status,
    enquiryCount: supportOnlyCustomerView ? 0 : c._count.enquiries,
    ticketCount: c._count.supportRequests,
    registeredAt: formatDisplayDate(c.registeredAt),
  }));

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
    assignedStaffId: t.assignedStaffId ?? "",
    assignedStaffName: t.assignedStaffName,
    adminReply: t.adminReply || undefined,
    updatedAt: formatDisplayDate(t.updatedAt),
    createdAt: formatDisplayDate(t.createdAt),
  }));

  return ok({
    admin: adminMeta,
    metrics: {
      totalEnquiries,
      newEnquiries,
      contactedEnquiries,
      followUpEnquiries,
      convertedEnquiries,
      closedEnquiries,
      registeredCustomers: customers.length,
      activeServices: services.filter((sv) => sv.active).length,
      totalServices: services.length,
      activeProducts: products.filter((p) => p.active).length,
      publishedPages: pages.filter((p) => p.status === "published").length,
      publishedBlogs: blogs.filter((b) => b.status === "published" || b.status === "PUBLISHED").length,
      pendingReviewBlogs: blogs.filter((b) => b.status === "pending_review" || b.status === "PENDING_REVIEW").length,
      draftBlogs: blogs.filter((b) => b.status === "draft" || b.status === "DRAFT").length,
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
      status: b.status,
      reviewComment: b.reviewComment,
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
    staffUsers: staffRows.map((st) => ({
      id: st.id,
      employeeId: st.employeeId,
      name: st.name,
      email: has("staff.view") || has("staff.manage") ? st.email : "",
      role: st.role,
      primaryRoleCode: st.userRoles[0]?.role.code ?? st.role,
      roles: st.userRoles.map((ur) => ur.role),
      department: st.department,
      reportingManagerId: st.reportingManagerId ?? "",
      reportingManagerName: st.reportingManager?.name ?? "",
      legacyRoleNotice: st.legacyRoleNotice,
      active: st.active,
      mfaEnabled: st.mfaEnabled,
      assignedEnquiryCount: st._count.enquiries,
      assignedTicketCount: st._count.assignedTickets,
      lastLoginAt: st.lastLoginAt ? formatDisplayDateTime(st.lastLoginAt) : "Never",
      createdAt: formatDisplayDate(st.createdAt),
    })),
    roles: roleRows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      isProtected: r.isProtected,
      active: r.active,
      enquiryScope: r.enquiryScope,
      customerScope: r.customerScope,
      supportScope: r.supportScope,
      assignedStaffCount: r._count.userRoles,
      permissions: r.permissions.map((p) => p.permission.code).sort(),
    })),
    allPermissions: permissionRows.map((p) => ({
      id: p.id,
      code: p.code,
      module: p.module,
      action: p.action,
      label: p.label,
      isSuperOnly: p.isSuperOnly,
    })),
    tickets,
    auditLogs,
  });
}
