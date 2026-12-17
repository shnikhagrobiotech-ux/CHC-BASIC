import { getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const session = await getSessionFromCookies();
  const db = getDb();
  if (!session) {
    return ok({
      result: { isLowScore: false, isBureauAcquired: false },
    });
  }
  const cibil = db.bureaus.CIBIL.score;
  return ok({
    result: {
      isLowScore: cibil <= 680,
      isBureauAcquired: true,
    },
  });
}
