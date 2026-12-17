import {
  getSessionFromCookies,
  ok,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST() {
  const session = await getSessionFromCookies();
  if (session) {
    await revokeSessionByToken(session.token);
  }
  const res = ok({ loggedOut: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
