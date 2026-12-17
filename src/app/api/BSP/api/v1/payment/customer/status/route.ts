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
  const activeFixes = db.disputeIssues.items.filter((i) => i.status !== "Fixed");
  return ok({
    DISPUTE_ISSUES: {
      count: activeFixes.length,
      eligible: db.disputeIssues.eligible && activeFixes.length > 0,
      items: activeFixes,
    },
    CREDIT_HEALTH: { active: true, plan: "Annual Pro" },
    CREDIT_ASSIST: { active: false },
    CREDIT_RECTIFICATION: { active: false },
  });
}
