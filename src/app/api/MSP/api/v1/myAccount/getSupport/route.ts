import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb } from "@/lib/store";

const FAQS = [
  {
    id: "faq_1",
    category: "Credit Score",
    question: "How often is my free credit score updated on Credit Help Center?",
    answer:
      "Your credit score and report are refreshed every 30 days automatically across CIBIL, Experian, Equifax, and CRIF Highmark. You can also trigger an on-demand refresh from your dashboard.",
  },
  {
    id: "faq_2",
    category: "Credit Score",
    question: "Does checking my CIBIL score on Credit Help Center lower my score?",
    answer:
      "No. Checking your own credit score on Credit Help Center is treated as a soft enquiry and has zero negative impact on your credit score.",
  },
  {
    id: "faq_3",
    category: "Account Aggregator",
    question: "How does Finvu Account Aggregator work?",
    answer:
      "Finvu is an RBI-licensed Account Aggregator that lets you securely share your bank balances and statements with your explicit consent, which you can pause or revoke anytime.",
  },
  {
    id: "faq_4",
    category: "Offers & Loans",
    question: "What are Pre-Approved offers on MyAccount?",
    answer:
      "Pre-Approved offers are matched to your credit bureau profile and income details for faster digital verification and higher approval odds.",
  },
];

export async function GET() {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  return ok({
    faqs: FAQS,
    tickets: db.tickets,
  });
}
