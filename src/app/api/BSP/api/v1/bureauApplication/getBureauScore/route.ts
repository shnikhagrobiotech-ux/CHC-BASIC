import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { computeScoreBand, getDb, saveDb } from "@/lib/store";
import type { BureauType } from "@/lib/types";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const body = await request.json().catch(() => ({}));
  const bureau = String(body?.bureau ?? "CIBIL").toUpperCase() as BureauType;

  const db = getDb();
  const target = db.bureaus[bureau] ?? db.bureaus.CIBIL;
  const delta = Math.floor(Math.random() * 7) - 1; // -1 to +5 realistic minor pull change
  const nextScore = Math.max(300, Math.min(900, target.score + delta));

  target.previousScore = target.score;
  target.score = nextScore;
  target.scoreBand = computeScoreBand(nextScore);
  target.reportRefreshDate = "Just now";
  if (target.history.length > 0) {
    target.history[target.history.length - 1] = {
      month: "Dec",
      score: nextScore,
    };
  }
  saveDb(db);

  return ok({
    bureau: target.creditBureauType,
    score: target.score,
    previousScore: target.previousScore,
    scoreBand: target.scoreBand,
    reportRefreshDate: target.reportRefreshDate,
  });
}
