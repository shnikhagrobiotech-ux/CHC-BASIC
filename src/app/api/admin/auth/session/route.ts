import { getAdminSessionFromCookies, getSessionFromCookies, ok } from "@/lib/auth";

export async function GET() {
  const adminSession = await getAdminSessionFromCookies();
  if (adminSession) {
    return ok({
      authenticated: true,
      role: "ADMIN" as const,
      staffRole: adminSession.staffRole,
      staffId: adminSession.staffId ?? adminSession.customerId,
      displayName: adminSession.displayName ?? "CreditOps Admin",
    });
  }
  const customerSession = await getSessionFromCookies();
  if (customerSession) {
    return ok({
      authenticated: true,
      role: "USER" as const,
      staffRole: null,
      displayName: customerSession.displayName ?? "Customer",
    });
  }
  return ok({ authenticated: false, role: null, staffRole: null, displayName: null });
}
