import { ok, requireAdminFromCookies } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const db = getDb();
  const openFixes = db.disputeIssues.items.filter(
    (i) => i.status !== "Fixed" && i.status !== "Rejected"
  ).length;
  const pendingApps = db.leads.filter(
    (a) => a.status !== "Approved" && a.status !== "Rejected"
  ).length;
  const activeLeads = db.customerLeads.filter(
    (l) => l.stage !== "Converted" && l.stage !== "Dropped"
  ).length;

  const totalEnquiries = db.enquiries.length;
  const newEnquiries = db.enquiries.filter((e) => e.status === "New").length;
  const contactedEnquiries = db.enquiries.filter(
    (e) => e.status === "Contacted" || e.status === "Interested" || e.status === "Follow-up"
  ).length;
  const closedEnquiries = db.enquiries.filter(
    (e) => e.status === "Closed" || e.status === "Converted"
  ).length;

  return ok({
    admin: {
      role: guard.session.role,
      staffRole: guard.session.staffRole,
      staffId: guard.session.staffId ?? guard.session.customerId,
      mobileNo: guard.session.mobileNo,
      displayName: guard.session.displayName ?? "CreditOps Admin",
    },
    metrics: {
      totalEnquiries,
      newEnquiries,
      contactedEnquiries,
      closedEnquiries,
      registeredCustomers: db.customers.length,
      activeServices: db.services.filter((s) => s.active).length,
      totalServices: db.services.length,
      activeProducts: db.products.filter((p) => p.active).length,
      publishedPages: db.pages.filter((p) => p.status === "published").length,
      totalLeads: db.customerLeads.length,
      activeLeads,
      totalFixes: db.disputeIssues.items.length,
      openFixes,
      totalApplications: db.leads.length,
      pendingApps,
      openTickets: db.tickets.filter((t) => t.status !== "Resolved").length,
    },
    enquiries: db.enquiries,
    recentEnquiries: db.enquiries.slice(0, 6),
    customers: db.customers,
    services: db.services,
    products: db.products,
    banners: db.banners,
    pages: db.pages,
    media: db.media,
    navigation: db.navigation,
    settings: db.settings,
    cmsHomepage: db.cmsHomepage,
    staffUsers:
      guard.session.staffRole === "SUPER_ADMIN"
        ? db.staffUsers.map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email,
            role: s.role,
            active: s.active,
            mfaEnabled: s.mfaEnabled,
            lastLoginAt: s.lastLoginAt,
            createdAt: s.createdAt,
          }))
        : [],
    customerLeads: db.customerLeads,
    fixes: db.disputeIssues.items,
    applications: db.leads,
    offers: db.offers,
    tickets: db.tickets,
    auditLogs: db.auditLogs ?? [],
  });
}
