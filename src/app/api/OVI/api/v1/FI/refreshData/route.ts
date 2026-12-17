import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/store";

export async function POST() {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  db.finvuAccounts = db.finvuAccounts.map((acc) => {
    if (!acc.consentActive) return acc;
    const delta = Math.round((Math.random() * 600 - 150) * 100) / 100;
    return {
      ...acc,
      balance: Math.max(0, Math.round((acc.balance + delta) * 100) / 100),
      lastSyncedAt: "Just now",
    };
  });
  saveDb(db);
  const totalBalance = db.finvuAccounts
    .filter((a) => a.consentActive)
    .reduce((sum, a) => sum + a.balance, 0);

  return ok({
    consentId: db.finvuConsentId,
    totalBalance,
    accounts: db.finvuAccounts,
  });
}
