import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const body = await request.json().catch(() => null);
  const accountId = String(body?.accountId ?? "");
  const consentActive = Boolean(body?.consentActive);

  const db = getDb();
  const idx = db.finvuAccounts.findIndex((a) => a.accountId === accountId);
  if (idx === -1) {
    return fail("Linked account not found", 404);
  }
  db.finvuAccounts[idx].consentActive = consentActive;
  saveDb(db);

  return ok({
    account: db.finvuAccounts[idx],
    accounts: db.finvuAccounts,
  });
}
