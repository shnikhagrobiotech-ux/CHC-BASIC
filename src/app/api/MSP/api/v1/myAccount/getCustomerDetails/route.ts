import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  return ok({
    customer: db.customer,
    devices: db.devices,
  });
}
