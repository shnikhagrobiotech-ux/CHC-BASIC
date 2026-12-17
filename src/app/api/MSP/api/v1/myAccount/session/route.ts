import { getSessionFromCookies, ok } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/env";
import { getDb } from "@/lib/store";

export async function GET() {
  if (!isDemoModeEnabled()) {
    return ok({ authenticated: false, demoModeEnabled: false, user: null });
  }
  const session = await getSessionFromCookies();
  if (!session) {
    return ok({ authenticated: false, demoModeEnabled: true, user: null });
  }
  const db = getDb();
  return ok({
    authenticated: true,
    demoModeEnabled: true,
    accessToken: session.token,
    customerId: session.customerId,
    visitId: session.visitId,
    user: {
      ...db.customer,
      customerId: session.customerId,
      mobileNo: session.mobileNo,
    },
  });
}
