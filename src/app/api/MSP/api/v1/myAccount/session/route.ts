import { getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return ok({ authenticated: false, user: null });
  }
  const db = getDb();
  return ok({
    authenticated: true,
    accessToken: session.token,
    customerId: db.customer.customerId,
    visitId: session.visitId,
    user: db.customer,
  });
}
