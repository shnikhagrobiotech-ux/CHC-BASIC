import { ADMIN_COOKIE_NAME, getAdminSessionFromCookies, ok } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/store";

export async function POST() {
  const session = await getAdminSessionFromCookies();
  if (session) {
    const db = getDb();
    delete db.sessions[session.token];
    saveDb(db);
  }
  const res = ok({ loggedOut: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
