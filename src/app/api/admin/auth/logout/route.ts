import {
  ADMIN_COOKIE_NAME,
  getAdminSessionFromCookies,
  ok,
  revokeSessionByToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/db-store";

export async function POST() {
  const session = await getAdminSessionFromCookies();
  if (session) {
    await revokeSessionByToken(session.token);
    await writeAuditLog({
      actor: session.displayName,
      adminUserId: session.adminUserId,
      entityType: "Staff",
      entityId: session.adminUserId,
      action: "Admin Sign Out",
      summary: "Revoked active admin session on logout.",
    }).catch(() => {});
  }
  const res = ok({ loggedOut: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
