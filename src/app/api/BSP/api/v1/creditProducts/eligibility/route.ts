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
  const cibilScore = db.bureaus.CIBIL.score;
  return ok({
    creditHealth: { eligible: true, subscribed: true },
    creditAdvisor: {
      eligible: cibilScore < 750,
      criteria: cibilScore >= 750 ? "HIGHSCORE" : "LOWSCORE",
      isNTCCustomer: false,
      clickToAction: "CHR",
    },
    creditRectificationEligibilty: {
      eligible: db.disputeIssues.eligible,
      issueCount: db.disputeIssues.count,
    },
    collectionEligibility: { eligible: false },
    freed: { eligible: false },
  });
}
