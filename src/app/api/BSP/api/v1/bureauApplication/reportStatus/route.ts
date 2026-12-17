import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";
import type { BureauType } from "@/lib/types";

export async function POST() {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  const order: BureauType[] = ["CIBIL", "EXPERIAN", "EQUIFAX", "HIGHMARK"];
  return ok({
    customerProfile: db.customer,
    bureauTabOrderV2: {
      firstViewBureau: "CIBIL",
      orderedBureaus: order,
    },
    bureauList: order.map((key) => ({
      creditBureauType: key,
      status: db.bureaus[key].status,
      response: {
        creditReportInformation: {
          score: {
            current: {
              score: db.bureaus[key].score,
              previousScore: db.bureaus[key].previousScore,
              scoreBand: db.bureaus[key].scoreBand,
              reportRefreshDate: db.bureaus[key].reportRefreshDate,
              nextReportDate: db.bureaus[key].nextReportDate,
              isValidScore: db.bureaus[key].isValidScore,
              blurScore: false,
            },
          },
          factors: db.bureaus[key].factors,
          history: db.bureaus[key].history,
        },
      },
    })),
  });
}
