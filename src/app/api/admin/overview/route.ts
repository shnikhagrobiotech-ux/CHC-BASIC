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
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const isSuperAdmin = guard.session.staffRole === "SUPER_ADMIN";

  const [
    enquiries,
    customers,
    services,
    products,
    banners,
    pages,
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
    readBannersFromDb(false),
    readPagesFromDb(false),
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
    (e) => e.status === "Contacted" || e.status === "Interested" || e.status === "Follow-up"
  ).length;
  const closedEnquiries = enquiries.filter(
    (e) => e.status === "Closed" || e.status === "Converted"
  ).length;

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
      closedEnquiries,
      registeredCustomers: customers.length,
      activeServices: services.filter((s) => s.active).length,
      totalServices: services.length,
      activeProducts: products.filter((p) => p.active).length,
      publishedPages: pages.filter((p) => p.status === "published").length,
      totalLeads: 0,
      activeLeads: 0,
      totalFixes: 0,
      openFixes: 0,
      totalApplications: 0,
      pendingApps: 0,
      openTickets: tickets.filter((t) => t.status !== "Resolved").length,
    },
    enquiries,
    recentEnquiries: enquiries.slice(0, 6),
    customers: isSuperAdmin ? customers : customers.slice(0, 25),
    services,
    products,
    banners,
    pages,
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
    customerLeads: [],
    fixes: [],
    applications: [],
    offers: [],
    tickets,
    auditLogs: isSuperAdmin ? auditLogs : [],
  });
}
