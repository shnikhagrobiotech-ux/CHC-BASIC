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
  const body = await request.json().catch(() => ({}));
  const offerId = String(body?.offerId ?? "");
  const db = getDb();
  const offer = db.offers.find((o) => o.offerId === offerId);
  if (!offer) {
    return fail("Offer not found", 404);
  }

  const lead = {
    leadId: `LEAD-${Math.floor(100000 + Math.random() * 899999)}`,
    referenceNo: `CHCAPP-${Math.floor(10000 + Math.random() * 89999)}`,
    offerId: offer.offerId,
    productType: offer.subProductType,
    bannerTitle: offer.bannerTitle,
    lenderName: offer.lenderName,
    amountOrLimit: offer.maxLimitOrAmount,
    status: (offer.isPreApprovedOffer ? "Approved" : "Submitted") as "Approved" | "Submitted",
    createdAt: "16 Dec 2026",
  };
  db.leads.unshift(lead);
  saveDb(db);

  return ok({
    lead,
    message: "Application recorded in MyAccount.",
  });
}
