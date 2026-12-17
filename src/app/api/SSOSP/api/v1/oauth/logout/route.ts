import { getSessionFromCookies, ok, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/store";

export async function POST() {
  const session = await getSessionFromCookies();
  if (session) {
    const db = getDb();
    delete db.sessions[session.token];
    saveDb(db);
  }
  const res = ok({ loggedOut: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
