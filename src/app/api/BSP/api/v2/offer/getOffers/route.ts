import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function POST() {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  const personalizedOffers = db.offers.filter((o) => !o.isPreApprovedOffer);
  const preApproved = db.offers.filter((o) => o.isPreApprovedOffer);

  return ok({
    crosssellable: {
      popupDetails: null,
      products: {
        hasPreApprovedOffers: preApproved.length > 0,
        offers: db.offers,
        preApproved,
        personalizedOffers,
      },
    },
  });
}
