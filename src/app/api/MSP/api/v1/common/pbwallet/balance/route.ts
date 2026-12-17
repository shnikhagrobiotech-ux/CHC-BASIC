import { getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const session = await getSessionFromCookies();
  const db = getDb();
  if (!session) {
    return ok({ redeemable: null, authenticated: false });
  }
  return ok({
    redeemable: db.walletBalance,
    transactions: db.walletTransactions,
    authenticated: true,
  });
}
