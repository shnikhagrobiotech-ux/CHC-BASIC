import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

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

  const income = db.customer.monthlyIncome || 80000;
  const score = db.bureaus.CIBIL.score;
  const maxEligibleLoan = Math.min(2500000, Math.round((income * 15 * (score / 750)) / 10000) * 10000);

  return ok({
    offerId: offer.offerId,
    referenceNo: `QT-${Math.floor(100000 + Math.random() * 899999)}`,
    quoteList: [
      {
        partnerName: offer.lenderName,
        bannerTitle: offer.bannerTitle,
        eligibleAmount: offer.productType === "CC" ? offer.maxLimitOrAmount : `â‚¹${maxEligibleLoan.toLocaleString("en-IN")}`,
        rateOrFee: offer.interestOrFee,
        processingFee: offer.productType === "CC" ? "â‚¹0" : "0.99% + GST",
        estimatedEmi: offer.productType === "CC" ? "N/A (Revolving)" : `â‚¹${Math.round((maxEligibleLoan * 0.0215)).toLocaleString("en-IN")}/mo`,
        approvalOdds: offer.approvalChance,
      },
    ],
  });
}
