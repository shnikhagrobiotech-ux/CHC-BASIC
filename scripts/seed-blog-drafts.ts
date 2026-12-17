import { ensureDatabaseReady } from "../src/lib/db-store";
import { prisma } from "../src/lib/prisma";

const INITIAL_DRAFTS = [
  {
    id: "blg_draft_credit_score",
    title: "Understanding How Credit Scores Are Calculated in India",
    slug: "understanding-credit-scores-india",
    category: "Credit Score Education",
    excerpt:
      "Learn the five core factors—payment history, utilization, credit age, mix, and recent enquiries—that shape a credit profile.",
    contentHtml: `<h2>What Makes Up Your Credit Profile</h2>
<p>Credit bureaus evaluate repayment regularity, revolving credit card utilization, length of credit history, mix of secured and unsecured accounts, and recent hard enquiries.</p>
<h2>Practical Habits for Healthy Credit</h2>
<ul><li>Pay EMIs and credit card bills on or before the due date.</li><li>Keep revolving card utilization below 30% where possible.</li><li>Space out loan and card applications rather than submitting multiple enquiries together.</li></ul>`,
  },
  {
    id: "blg_draft_credit_report",
    title: "How to Read Your Credit Report and Spot Common Errors",
    slug: "how-to-read-credit-report-and-spot-errors",
    category: "Credit Score Education",
    excerpt:
      "A practical checklist for reviewing active tradelines, closed account remarks, and preparing lender NOC documents.",
    contentHtml: `<h2>Key Sections of a Credit Report</h2>
<p>Review personal identification fields, active vs. closed account statuses, reported balances, and enquiry logs.</p>
<h2>Handling Discrepancies</h2>
<p>When a closed loan or card still reflects an active balance, gather your lender No Objection Certificate (NOC) or closure confirmation before submitting a correction request.</p>`,
  },
  {
    id: "blg_draft_loan_eligibility",
    title: "Key Factors Lenders Review for Personal and Business Loan Eligibility",
    slug: "factors-lenders-review-loan-eligibility",
    category: "Personal Loans",
    excerpt:
      "Understand income stability, debt-to-income ratio, employment vintage, and documentation basics before applying.",
    contentHtml: `<h2>Income &amp; Repayment Capacity</h2>
<p>Lenders assess net monthly income, existing EMI obligations, and employer or business continuity to estimate comfortable repayment capacity.</p>
<h2>Preparing Documentation</h2>
<p>Keep KYC, salary slips or ITRs, and bank statements ready only for formal lender stages—never upload sensitive documents on initial enquiry forms.</p>`,
  },
  {
    id: "blg_draft_emi_calc",
    title: "How Reducing-Balance EMI Calculations Work",
    slug: "how-reducing-balance-emi-calculations-work",
    category: "Financial Calculators",
    excerpt:
      "See how principal, interest rate, and tenure interact in monthly loan repayments and total interest outgo.",
    contentHtml: `<h2>Monthly EMI Formula</h2>
<p>In a reducing-balance schedule, interest each month is calculated on the remaining principal rather than the original loan amount.</p>
<h2>Balancing Tenure and Interest</h2>
<p>Longer tenures reduce monthly EMIs while increasing total interest paid over the life of the loan.</p>`,
  },
  {
    id: "blg_draft_credit_cards",
    title: "Comparing Everyday Credit Cards vs. Secured FD-Backed Cards",
    slug: "comparing-everyday-credit-cards-vs-secured-cards",
    category: "Credit Cards",
    excerpt:
      "Understand annual fee waivers, reward caps, and how Fixed Deposit backed cards help new-to-credit users.",
    contentHtml: `<h2>Evaluating Total Card Cost</h2>
<p>Look beyond headline cashback percentages to check joining fees, annual fee waiver spend thresholds, and category caps.</p>
<h2>Secured Starter Cards</h2>
<p>FD-backed credit cards provide a practical entry point for individuals building a formal repayment track record.</p>`,
  },
];

async function seedDrafts() {
  await ensureDatabaseReady();
  let created = 0;
  let skipped = 0;
  for (const d of INITIAL_DRAFTS) {
    const exists = await prisma.blogPost.findUnique({ where: { slug: d.slug } });
    if (exists) {
      skipped++;
      continue;
    }
    await prisma.blogPost.create({
      data: {
        ...d,
        featuredImage: "/credit-help-center-logo.jpg",
        author: "Credit Help Center Editorial",
        status: "draft", // Never auto-publish unreviewed drafts
        metaTitle: `${d.title} | Credit Help Center`,
        metaDescription: d.excerpt,
        canonicalUrl: `/blog/${d.slug}`,
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
    });
    created++;
  }
  console.log(JSON.stringify({ status: "ok", createdDrafts: created, skipped }));
}

seedDrafts()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
