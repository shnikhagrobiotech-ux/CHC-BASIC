import { getAdminSessionFromCookies, getSessionFromCookies, ok } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/env";

export async function GET() {
  const adminSession = await getAdminSessionFromCookies();
  if (adminSession) {
    return ok({
      authenticated: true,
      role: "ADMIN" as const,
      staffRole: adminSession.staffRole,
      staffId: adminSession.staffId,
      displayName: adminSession.displayName,
      mfaEnabled: adminSession.mfaEnabled,
      demoModeEnabled: isDemoModeEnabled(),
    });
  }
  const customerSession = await getSessionFromCookies();
  if (customerSession) {
    return ok({
      authenticated: true,
      role: "USER" as const,
      staffRole: null,
      displayName: customerSession.displayName,
      demoModeEnabled: isDemoModeEnabled(),
    });
  }
  return ok({
    authenticated: false,
    role: null,
    staffRole: null,
    displayName: null,
    demoModeEnabled: isDemoModeEnabled(),
  });
}
