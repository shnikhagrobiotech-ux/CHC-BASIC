import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  const totalBalance = db.finvuAccounts
    .filter((a) => a.consentActive)
    .reduce((sum, a) => sum + a.balance, 0);

  return ok({
    consentId: db.finvuConsentId,
    totalBalance,
    accounts: db.finvuAccounts,
  });
}
