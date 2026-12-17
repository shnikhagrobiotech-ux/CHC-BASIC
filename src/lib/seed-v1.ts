import crypto from "node:crypto";
import type {
  BannerItem,
  CmsPage,
  CustomerRecord,
  EnquiryRecord,
  FinancialProduct,
  FinancialService,
  GeneralSettings,
  HomepageCmsState,
  HomepageContent,
  MediaAsset,
  NavigationConfig,
  StaffUser,
} from "./types";

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function createSeedCustomers(): CustomerRecord[] {
  return [];
}

export function createSeedEnquiries(): EnquiryRecord[] {
  return [];
}

export function createSeedServices(): FinancialService[] {
  return [
    {
      id: "srv_personal_loan",
      name: "Personal Loans",
      category: "Loans",
      slug: "personal-loan",
      icon: "banknote",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Compare unsecured personal loan schedules, fee disclosures, and monthly EMI estimates before applying.",
      detailedDescription:
        "Credit Help Center helps borrowers compare transparent personal loan interest bands, repayment tenures from 12 to 60 months, and estimated monthly obligations using our reducing-balance EMI calculator. Submit a basic enquiry to connect with our advisory desk.",
      benefits: [
        "Side-by-side tenure and APR comparison",
        "Clear documentation and fee guidance before you apply",
        "Clear processing fee and prepayment checklists",
      ],
      eligibilityInfo:
        "Typically available to salaried employees and self-employed individuals aged 21–60 with stable monthly income and regular repayment history.",
      requiredDocuments: [
        "Identity & Address KYC verification",
        "Latest 3 months salary slips or income proof",
        "Standard bank account statements (shared during formal lender review only)",
      ],
      faqs: [
        {
          q: "Does submitting a Personal Loan enquiry affect my credit score?",
          a: "No. Submitting a callback enquiry on Credit Help Center does not trigger any credit bureau enquiry.",
        },
        {
          q: "How can I estimate my monthly installment first?",
          a: "Use our Instant EMI Calculator to model principal, interest rate, and tenure before speaking with an advisor.",
        },
      ],
      ctaLabel: "Request Personal Loan Callback",
      ctaDestination: "/enquiry?service=Personal%20Loan",
      displayOrder: 1,
      active: true,
      seo: {
        metaTitle: "Personal Loans — Compare Terms & Request Callback | Credit Help Center",
        metaDescription:
          "Compare unsecured personal loan schedules, estimate monthly EMIs, and request a callback from Credit Help Center.",
        canonicalUrl: "/services/personal-loan",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "srv_credit_cards",
      name: "Credit Cards",
      category: "Credit Cards",
      slug: "credit-cards",
      icon: "credit-card",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Compare card benefits, annual fee waivers, UPI RuPay compatibility, and cashback structures.",
      detailedDescription:
        "Evaluate credit card fee structures, reward rates, fuel/dining perks, and secured FD-backed card options side by side without hidden surprises.",
      benefits: [
        "Clear breakdown of joining fees, annual fee waivers, and reward caps",
        "Dedicated comparison for UPI RuPay and secured starter cards",
        "Human advisory callback to help match card categories",
      ],
      eligibilityInfo:
        "Eligibility varies by card tier across salaried and self-employed applicants, subject to age, city coverage, and repayment profile.",
      requiredDocuments: [
        "Standard KYC identity and address proof during card issuer onboarding",
        "Income verification or Fixed Deposit confirmation for secured cards",
      ],
      faqs: [
        {
          q: "What is a secured FD credit card?",
          a: "A secured credit card issued against a Fixed Deposit helps new-to-credit users build payment history cleanly.",
        },
      ],
      ctaLabel: "Enquire About Credit Cards",
      ctaDestination: "/enquiry?service=Credit%20Cards",
      displayOrder: 2,
      active: true,
      seo: {
        metaTitle: "Credit Cards Comparison & Enquiry | Credit Help Center",
        metaDescription:
          "Compare everyday cashback, UPI RuPay, and secured FD credit card features with Credit Help Center.",
        canonicalUrl: "/services/credit-cards",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "srv_credit_score",
      name: "Credit Score Assistance",
      category: "Credit Score",
      slug: "credit-score",
      icon: "gauge",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Understand what influences your credit score and get personalized guidance from our advisory team.",
      detailedDescription:
        "Credit Help Center helps you understand how payment history, credit utilization, account age, and credit mix influence your credit profile before you apply for a loan or credit card.",
      benefits: [
        "Educational breakdown of key credit score factors",
        "One-on-one consultation to plan credit hygiene before borrowing",
        "Clear guidance without automated credit checks or misleading guarantees",
      ],
      eligibilityInfo:
        "Open to individuals seeking practical, human-assisted guidance on understanding credit scoring fundamentals.",
      requiredDocuments: ["No documents needed for initial consultation enquiries."],
      faqs: [
        {
          q: "Does requesting Credit Score Assistance trigger a credit inquiry?",
          a: "No. Submitting a consultation enquiry connects you with an advisor without triggering any credit bureau pull.",
        },
      ],
      ctaLabel: "Request Score Assistance",
      ctaDestination: "/enquiry?service=Credit%20Score%20Assistance",
      displayOrder: 3,
      active: true,
      seo: {
        metaTitle: "Credit Score Assistance & Guidance | Credit Help Center",
        metaDescription:
          "Understand credit score factors and connect with Credit Help Center for personalized consultation.",
        canonicalUrl: "/services/credit-score",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "17 Dec 2026",
    },
    {
      id: "srv_credit_improvement",
      name: "Credit Improvement Services",
      category: "Credit Improvement",
      slug: "credit-improvement",
      icon: "shield-check",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Human-assisted guidance on identifying reporting errors and raising structured bureau dispute tickets.",
      detailedDescription:
        "When closed accounts appear active or duplicate enquiries show up on a credit report, our team helps organize the checklist of documents needed to submit an accurate rectification request directly with the relevant lender or bureau.",
      benefits: [
        "Step-by-step guidance for resolving inaccurate bureau entries",
        "No misleading instant-boost promises — transparent, human support",
        "Dedicated follow-up tracking via advisor notes",
      ],
      eligibilityInfo:
        "Available to borrowers experiencing closed-account reporting lags, duplicate hard enquiries, or utilization reconciliation issues.",
      requiredDocuments: [
        "Lender No Objection Certificate (NOC) or closure letter (kept confidential during formal resolution)",
        "Existing bureau reference details",
      ],
      faqs: [
        {
          q: "Do you guarantee a fixed credit score increase?",
          a: "No. Credit scores only change when a lender or credit bureau verifies and updates your underlying account records.",
        },
      ],
      ctaLabel: "Speak to Credit Improvement Team",
      ctaDestination: "/enquiry?service=Credit%20Improvement",
      displayOrder: 4,
      active: true,
      seo: {
        metaTitle: "Credit Improvement & Dispute Guidance | Credit Help Center",
        metaDescription:
          "Get human-assisted guidance for resolving credit report discrepancies and tracking lender NOC updates.",
        canonicalUrl: "/services/credit-improvement",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "srv_home_loan",
      name: "Home Loans & Balance Transfer",
      category: "Loans",
      slug: "home-loan",
      icon: "home",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Plan property financing or home loan balance-transfer savings with long-tenure EMI modeling.",
      detailedDescription:
        "Evaluate interest rate differentials, remaining tenure amortization, and processing fees on new home loans and balance transfers before submitting an enquiry.",
      benefits: [
        "Long-tenure EMI impact estimates up to 30 years",
        "Balance transfer interest comparison checklists",
        "Advisor callback for documentation planning",
      ],
      eligibilityInfo:
        "Available for salaried and self-employed applicants purchasing residential property or refinancing an existing mortgage.",
      requiredDocuments: [
        "KYC identity and residence proof",
        "Income & employment records",
        "Property title chain & existing loan repayment schedule (during formal lender stage)",
      ],
      faqs: [
        {
          q: "When does a Home Loan balance transfer make sense?",
          a: "Usually when there is a meaningful interest-rate reduction across substantial remaining principal and tenure, after factoring in transfer charges.",
        },
      ],
      ctaLabel: "Request Home Loan Consultation",
      ctaDestination: "/enquiry?service=Home%20Loan",
      displayOrder: 5,
      active: true,
      seo: {
        metaTitle: "Home Loans & Balance Transfer Planning | Credit Help Center",
        metaDescription:
          "Plan residential home loan EMIs and compare balance-transfer costs with Credit Help Center.",
        canonicalUrl: "/services/home-loan",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "srv_business_loan",
      name: "Business Loans",
      category: "Loans",
      slug: "business-loan",
      icon: "briefcase",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Review MSME working capital and term-loan repayment structures tailored to business cashflows.",
      detailedDescription:
        "Understand collateral-free MSME working capital options, term repayment schedules, and turnover requirements through clear human-guided enquiry support.",
      benefits: [
        "Compare term vs working-capital structures",
        "Model monthly business cashflow obligations via EMI tools",
        "Direct human callback support without complex forms",
      ],
      eligibilityInfo:
        "Intended for registered proprietorships, partnerships, and private limited businesses with established vintage.",
      requiredDocuments: [
        "Business registration proof (GST / Udyam / Shop Act)",
        "Audited financials & ITRs (at formal lender review stage only)",
      ],
      faqs: [
        {
          q: "Do I need to upload GST returns or bank PDFs on your website?",
          a: "No. Submit a simple callback enquiry first—never upload sensitive documents on our public enquiry form.",
        },
      ],
      ctaLabel: "Request Business Loan Callback",
      ctaDestination: "/enquiry?service=Business%20Loan",
      displayOrder: 6,
      active: true,
      seo: {
        metaTitle: "Business Loans for MSMEs | Credit Help Center",
        metaDescription:
          "Explore working capital and term business loan guides and request an advisor callback.",
        canonicalUrl: "/services/business-loan",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "srv_lap",
      name: "Loan Against Property",
      category: "Loans",
      slug: "loan-against-property",
      icon: "home",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Compare secured Loan Against Property options for business expansion or personal liquidity needs.",
      detailedDescription:
        "Evaluate secured mortgage-backed financing options against residential or commercial property with transparent EMI modeling and human advisory support.",
      benefits: [
        "Longer repayment tenures with lower monthly EMI obligations",
        "Clear documentation and valuation checklists",
        "Personalized callback consultation",
      ],
      eligibilityInfo:
        "Available to salaried and self-employed property owners subject to formal lender property and income appraisal.",
      requiredDocuments: [
        "Standard KYC identity and address proof",
        "Income & financial statements (at formal lender stage only)",
        "Property ownership and title documents",
      ],
      faqs: [
        {
          q: "What properties are typically eligible?",
          a: "Self-occupied or rented residential and commercial properties with clear title, subject to lender policy.",
        },
      ],
      ctaLabel: "Enquire About LAP",
      ctaDestination: "/enquiry?service=Loan%20Against%20Property",
      displayOrder: 7,
      active: true,
      seo: {
        metaTitle: "Loan Against Property Assistance | Credit Help Center",
        metaDescription:
          "Compare Loan Against Property terms, estimate EMIs, and request a consultation.",
        canonicalUrl: "/services/loan-against-property",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "17 Dec 2026",
    },
    {
      id: "srv_credit_report",
      name: "Credit Report Assistance",
      category: "Credit Improvement",
      slug: "credit-report-assistance",
      icon: "shield-check",
      featuredImage: "/credit-help-center-logo.jpg",
      shortDescription:
        "Human-assisted walkthrough of your credit report sections, account statuses, and dispute documentation.",
      detailedDescription:
        "Our team helps you read your credit report line by line, understand account status codes, and prepare accurate supporting records when raising corrections with lenders.",
      benefits: [
        "Plain-language explanation of tradeline statuses and remarks",
        "Checklist of lender closure documents and NOCs",
        "Transparent consultation without automated credit repair claims",
      ],
      eligibilityInfo:
        "Available to anyone looking for structured guidance on understanding or reconciling their credit report.",
      requiredDocuments: ["No documents required for initial consultation enquiries."],
      faqs: [
        {
          q: "Can accurate negative history be removed?",
          a: "No. Only verified reporting inaccuracies can be corrected by the reporting lender or credit bureau.",
        },
      ],
      ctaLabel: "Request Report Assistance",
      ctaDestination: "/enquiry?service=Credit%20Report%20Assistance",
      displayOrder: 8,
      active: true,
      seo: {
        metaTitle: "Credit Report Assistance | Credit Help Center",
        metaDescription:
          "Get human-assisted help understanding your credit report and preparing accurate correction checklists.",
        canonicalUrl: "/services/credit-report-assistance",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "17 Dec 2026",
    },
  ];
}

export function createSeedProducts(): FinancialProduct[] {
  return [
    {
      id: "prod_pl_standard",
      name: "Flexible Term Personal Loan Guide",
      category: "Personal Loan",
      lenderName: "Credit Help Center Showcase",
      lenderLogo: "/credit-help-center-logo.jpg",
      productImage: "/credit-help-center-logo.jpg",
      description:
        "Illustrative unsecured personal installment schedule designed for structured 12–60 month repayments.",
      interestRateOrApr: "10.65% – 14.50% p.a. (Illustrative)",
      fees: "Up to 1.0% processing fee (sample terms)",
      eligibilityInfo: "Salaried applicants 21–60 yrs with steady documented income.",
      termsAndConditions: "Illustrative listing for comparison planning; final lender terms apply upon formal verification.",
      ctaLabel: "Enquire Now",
      externalUrl: "/enquiry?service=Personal%20Loan",
      featured: true,
      active: true,
      displayOrder: 1,
      updatedAt: "16 Dec 2026",
    },
    {
      id: "prod_cc_rupay",
      name: "Everyday Cashback RuPay Card",
      category: "Credit Card",
      lenderName: "Credit Help Center Showcase",
      lenderLogo: "/credit-help-center-logo.jpg",
      productImage: "/credit-help-center-logo.jpg",
      description:
        "Illustrative UPI-enabled everyday credit card listing highlighting transparent annual fee waiver criteria.",
      interestRateOrApr: "0% Annual Fee (Waiver Eligible) · Sample",
      fees: "Zero joining fee (illustrative listing)",
      eligibilityInfo: "Salaried and self-employed applicants meeting regular credit criteria.",
      termsAndConditions: "Sample showcase listing. No live card issuance takes place on this demo portal.",
      ctaLabel: "Request Card Callback",
      externalUrl: "/enquiry?service=Credit%20Cards",
      featured: true,
      active: true,
      displayOrder: 2,
      updatedAt: "16 Dec 2026",
    },
    {
      id: "prod_hl_bt",
      name: "Residential Home Loan & Balance Transfer",
      category: "Home Loan",
      lenderName: "Credit Help Center Showcase",
      lenderLogo: "/credit-help-center-logo.jpg",
      productImage: "/credit-help-center-logo.jpg",
      description:
        "Long-tenure housing finance comparison reference covering up to 30-year amortization schedules.",
      interestRateOrApr: "8.45% – 9.60% p.a. (Illustrative)",
      fees: "Standard legal & valuation charges as per lender schedule",
      eligibilityInfo: "Residential property buyers and existing mortgage holders.",
      termsAndConditions: "Illustrative terms displayed for planning only.",
      ctaLabel: "Request Home Loan Callback",
      externalUrl: "/enquiry?service=Home%20Loan",
      featured: true,
      active: true,
      displayOrder: 3,
      updatedAt: "16 Dec 2026",
    },
    {
      id: "prod_bl_msme",
      name: "MSME Working Capital Term Facility",
      category: "Business Loan",
      lenderName: "Credit Help Center Showcase",
      lenderLogo: "/credit-help-center-logo.jpg",
      productImage: "/credit-help-center-logo.jpg",
      description:
        "Illustrative business cashflow financing listing for growing retail, service, and trading enterprises.",
      interestRateOrApr: "12.00% – 16.50% p.a. (Illustrative)",
      fees: "Up to 1.5% administrative charge",
      eligibilityInfo: "Businesses with minimum 24 months operating vintage.",
      termsAndConditions: "Illustrative planning listing; subject to formal underwriting.",
      ctaLabel: "Enquire for Business Loan",
      externalUrl: "/enquiry?service=Business%20Loan",
      featured: false,
      active: true,
      displayOrder: 4,
      updatedAt: "16 Dec 2026",
    },
  ];
}

export function createSeedBanners(): BannerItem[] {
  return [
    {
      id: "ban_multi_bureau",
      eyebrow: "Four-bureau overview",
      title: "Understand your credit profile with human guidance",
      description:
        "Explore sample credit score trends, utilization benchmarks, and clear repayment metrics before submitting any formal application.",
      desktopImage: "/credit-help-center-logo.jpg",
      mobileImage: "/credit-help-center-logo.jpg",
      ctaLabel: "Explore Credit Score Guide",
      destinationUrl: "/services/credit-score",
      highlights: ["Advisor consultation", "Clear factor breakdown"],
      displayOrder: 1,
      active: true,
      updatedAt: "16 Dec 2026",
    },
    {
      id: "ban_transparent_compare",
      eyebrow: "Transparent comparison",
      title: "Compare personal loans, home loans & credit cards cleanly",
      description:
        "Review illustrative interest bands, fee checklists, and monthly EMI figures side by side, then request a human callback.",
      desktopImage: "/credit-help-center-logo.jpg",
      mobileImage: "/credit-help-center-logo.jpg",
      ctaLabel: "Submit Callback Enquiry",
      destinationUrl: "/enquiry",
      highlights: ["No PAN required on enquiry", "Human advisory callback"],
      displayOrder: 2,
      active: true,
      updatedAt: "16 Dec 2026",
    },
    {
      id: "ban_dispute_support",
      eyebrow: "ScoreFix guidance",
      title: "Human-guided support for credit report discrepancies",
      description:
        "Get checklist support to follow up on closed-account updates, duplicate enquiries, or lender NOC documentation.",
      desktopImage: "/credit-help-center-logo.jpg",
      mobileImage: "/credit-help-center-logo.jpg",
      ctaLabel: "Explore Credit Improvement",
      destinationUrl: "/services/credit-improvement",
      highlights: ["Zero misleading guarantees", "Document checklist assistance"],
      displayOrder: 3,
      active: true,
      updatedAt: "16 Dec 2026",
    },
  ];
}

export function createSeedPages(): CmsPage[] {
  return [
    {
      id: "pg_about",
      title: "About Credit Help Center",
      slug: "about",
      pageType: "about",
      summary:
        "Credit Help Center is an educational financial services directory and enquiry assistance platform focused on clarity and transparency.",
      contentHtml: `<h2>Our Mission</h2>
<p>Credit Help Center helps retail borrowers compare credit card features, personal loan schedules, housing finance costs, and credit score fundamentals in plain language—before initiating formal lender applications.</p>
<h3>What We Focus On</h3>
<ul>
  <li><strong>Clear Comparisons:</strong> Side-by-side illustrative rates, fees, and tenure calculations without hidden assumptions.</li>
  <li><strong>Privacy-First Enquiries:</strong> Our general callback enquiry forms never request PAN, Aadhaar, or bank statements online.</li>
  <li><strong>Honest Credit Guidance:</strong> Educational tools and human support for credit report dispute checklists without false score-boost guarantees.</li>
</ul>`,
      status: "published",
      seo: {
        metaTitle: "About Us | Credit Help Center",
        metaDescription:
          "Learn how Credit Help Center helps borrowers compare loans, credit cards, and credit hygiene clearly.",
        canonicalUrl: "/about",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "pg_contact",
      title: "Contact Credit Help Center",
      slug: "contact",
      pageType: "contact",
      summary:
        "Reach our advisory support desk during business hours or submit a callback enquiry online.",
      contentHtml: `<h2>Get in Touch</h2>
<p>Need help comparing personal loan tenures, checking credit card fee structures, or raising a report discrepancy query? Reach out to our support team using the channels below or submit an online enquiry.</p>
<ul>
  <li><strong>Support Desk Hours:</strong> Monday to Saturday, 9:30 AM – 6:30 PM IST</li>
  <li><strong>Email:</strong> support@credithelpcenter.in</li>
  <li><strong>Callback Enquiries:</strong> Use the quick enquiry form on this page for a response within one business day.</li>
</ul>`,
      status: "published",
      seo: {
        metaTitle: "Contact Us | Credit Help Center",
        metaDescription:
          "Contact Credit Help Center support for loan comparisons, credit card guidance, and credit report help.",
        canonicalUrl: "/contact",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "pg_privacy",
      title: "Privacy Policy",
      slug: "privacy-policy",
      pageType: "privacy",
      summary: "How Credit Help Center collects, limits, and protects enquiry contact details.",
      contentHtml: `<h2>Privacy &amp; Data Minimization</h2>
<p>Credit Help Center collects only the minimum contact details needed to answer your enquiry (full name, mobile number, email address, city, and selected service). We do <strong>not</strong> ask for PAN, Aadhaar, or bank statements on public callback forms.</p>
<h3>How Information Is Used</h3>
<ul>
  <li>Responding to requested loan, credit card, or credit improvement enquiries.</li>
  <li>Recording operational follow-up notes inside our authorized staff console.</li>
  <li>Maintaining compliance with customer consent preferences.</li>
</ul>`,
      status: "published",
      seo: {
        metaTitle: "Privacy Policy | Credit Help Center",
        metaDescription: "Read Credit Help Center's privacy policy and data minimization commitment.",
        canonicalUrl: "/privacy-policy",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "pg_terms",
      title: "Terms & Conditions",
      slug: "terms",
      pageType: "terms",
      summary: "Terms governing public calculator use, illustrative listings, and callback enquiries.",
      contentHtml: `<h2>Terms of Use</h2>
<p>By accessing Credit Help Center, you acknowledge that interest rates, loan amounts, card fees, and MyAccount bureau previews displayed on this platform are illustrative and subject to formal verification by authorized lending institutions.</p>
<h3>Calculator Accuracy Disclaimer</h3>
<p>Our EMI, SIP, and Fixed Deposit calculators use standard mathematical formulas for estimation only and exclude applicable taxes, stamp duty, or lender-specific charges.</p>`,
      status: "published",
      seo: {
        metaTitle: "Terms & Conditions | Credit Help Center",
        metaDescription: "Terms and conditions for using Credit Help Center tools and enquiry services.",
        canonicalUrl: "/terms",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
    {
      id: "pg_disclaimer",
      title: "Platform Disclaimer",
      slug: "disclaimer",
      pageType: "disclaimer",
      summary: "Clear disclosure separating illustrative demo previews from live financial underwriting.",
      contentHtml: `<h2>Important Disclosure</h2>
<p>Credit Help Center operates as a financial information directory and human-assisted enquiry platform. Credit score figures shown in public or demo views are illustrative sample data unless connected to an authorized bureau integration. We do not issue automated loan approvals or guarantee credit score changes.</p>`,
      status: "published",
      seo: {
        metaTitle: "Disclaimer | Credit Help Center",
        metaDescription: "Platform disclosures and illustrative demonstration notices for Credit Help Center.",
        canonicalUrl: "/disclaimer",
        ogImage: "/credit-help-center-logo.jpg",
        noIndex: false,
      },
      updatedAt: "16 Dec 2026",
    },
  ];
}

export function createSeedMedia(): MediaAsset[] {
  return [
    {
      id: "med_logo_primary",
      url: "/credit-help-center-logo.jpg",
      filename: "credit-help-center-logo.jpg",
      altText: "Credit Help Center primary brand mark",
      mimeType: "image/jpeg",
      sizeBytes: 42180,
      uploadedBy: "System Seed",
      createdAt: "16 Dec 2026",
    },
  ];
}

export function createSeedNavigation(): NavigationConfig {
  return {
    headerMenus: [
      {
        id: "nav_credit_score",
        label: "Credit Score",
        href: "/services/credit-score",
        visible: true,
        order: 1,
        items: [
          { label: "Credit Score Assistance", href: "/services/credit-score", tag: "Guidance", visible: true },
          { label: "Credit Improvement Services", href: "/services/credit-improvement", visible: true },
          { label: "Open Customer Demo Dashboard", href: "/myaccount/dashboard", visible: true },
        ],
      },
      {
        id: "nav_loans",
        label: "Loans",
        href: "/services/personal-loan",
        visible: true,
        order: 2,
        items: [
          { label: "Personal Loans", href: "/services/personal-loan", visible: true },
          { label: "Home Loans", href: "/services/home-loan", visible: true },
          { label: "Business Loans", href: "/services/business-loan", visible: true },
          { label: "Loan Against Property", href: "/services/loan-against-property", visible: true },
          { label: "Request Loan Enquiry", href: "/enquiry", visible: true },
        ],
      },
      {
        id: "nav_cards",
        label: "Credit Cards",
        href: "/services/credit-cards",
        visible: true,
        order: 3,
        items: [
          { label: "Compare Credit Cards", href: "/services/credit-cards", visible: true },
          { label: "Request Card Callback", href: "/enquiry?service=Credit%20Cards", visible: true },
        ],
      },
      {
        id: "nav_calculators",
        label: "Calculators",
        href: "/calculators",
        visible: true,
        order: 4,
        items: [
          { label: "Loan EMI Calculator", href: "/calculators?tab=emi", visible: true },
          { label: "Mutual Fund SIP Calculator", href: "/calculators?tab=sip", visible: true },
          { label: "Fixed Deposit Calculator", href: "/calculators?tab=fd", visible: true },
        ],
      },
      {
        id: "nav_company",
        label: "About",
        href: "/about",
        visible: true,
        order: 5,
        items: [
          { label: "About Us", href: "/about", visible: true },
          { label: "Contact Us", href: "/contact", visible: true },
          { label: "Financial Guides & Blog", href: "/blog", visible: true },
          { label: "Submit Enquiry", href: "/enquiry", tag: "Callback", visible: true },
        ],
      },
    ],
    footerColumns: [
      {
        id: "fc_services",
        title: "Services",
        links: [
          { label: "Personal Loans", href: "/services/personal-loan", visible: true },
          { label: "Home Loans", href: "/services/home-loan", visible: true },
          { label: "Business Loans", href: "/services/business-loan", visible: true },
          { label: "Credit Cards", href: "/services/credit-cards", visible: true },
          { label: "Credit Improvement", href: "/services/credit-improvement", visible: true },
        ],
      },
      {
        id: "fc_tools",
        title: "Tools & Guides",
        links: [
          { label: "Credit Score Assistance", href: "/services/credit-score", visible: true },
          { label: "Credit Report Assistance", href: "/services/credit-report-assistance", visible: true },
          { label: "Financial Blog", href: "/blog", visible: true },
          { label: "Loan EMI Calculator", href: "/calculators?tab=emi", visible: true },
          { label: "Callback Enquiry Form", href: "/enquiry", visible: true },
        ],
      },
      {
        id: "fc_company",
        title: "Company",
        links: [
          { label: "About Us", href: "/about", visible: true },
          { label: "Contact Us", href: "/contact", visible: true },
          { label: "Privacy Policy", href: "/privacy-policy", visible: true },
          { label: "Terms & Conditions", href: "/terms", visible: true },
          { label: "Disclaimer", href: "/disclaimer", visible: true },
        ],
      },
      {
        id: "fc_account",
        title: "Customer Portal",
        links: [
          { label: "OTP Sign In", href: "/login", visible: true },
          { label: "Create Demo Account", href: "/signup", visible: true },
          { label: "MyAccount Dashboard", href: "/myaccount/dashboard", visible: true },
          { label: "Help & Support", href: "/myaccount/support", visible: true },
        ],
      },
    ],
    mobileLinks: [
      { label: "Personal Loans", href: "/services/personal-loan", visible: true },
      { label: "Home Loans", href: "/services/home-loan", visible: true },
      { label: "Business Loans", href: "/services/business-loan", visible: true },
      { label: "Credit Cards", href: "/services/credit-cards", visible: true },
      { label: "Credit Score", href: "/services/credit-score", visible: true },
      { label: "Credit Improvement", href: "/services/credit-improvement", visible: true },
      { label: "Calculators", href: "/calculators", visible: true },
      { label: "Enquiry Form", href: "/enquiry", visible: true },
      { label: "About & Contact", href: "/about", visible: true },
    ],
  };
}

export function createSeedSettings(): GeneralSettings {
  return {
    websiteName: "Credit Help Center",
    tagline: "Loans, cards & credit score",
    logoUrl: "/credit-help-center-logo.jpg",
    faviconUrl: "/icon.jpg",
    businessAddress: "Level 4, Enkay Tower, Udyog Vihar Phase V, Gurugram, Haryana 122016",
    contactNumber: "+91 1800 000 0000",
    whatsappNumber: "910000000000",
    supportEmail: "support@credithelpcenter.in",
    businessHours: "Mon–Sat, 9:30 AM – 6:30 PM IST",
    socialLinks: {
      linkedin: "https://www.linkedin.com",
      twitter: "https://x.com",
      instagram: "https://www.instagram.com",
    },
    footerCopyright: "Credit Help Center · Financial Services Directory & Enquiry Platform",
    brandPrimaryColor: "#0968D5",
    darkSurfaceColor: "#11141C",
  };
}

export function createSeedHomepageContent(): HomepageContent {
  return {
    heroEyebrow: "Financial guidance · Loan comparison · Credit assistance",
    heroTitle: "Make informed financial decisions with Credit Help Center.",
    heroDescription:
      "Explore loan options, understand your credit profile, calculate EMIs and connect with our team for personalized financial assistance.",
    heroPrimaryCtaLabel: "Get Financial Assistance",
    heroPrimaryCtaHref: "/enquiry",
    heroSecondaryCtaLabel: "Explore Services",
    heroSecondaryCtaHref: "#marketplace",
    heroArtworkImage: "",
    servicesHeading: "Financial services & enquiry directory",
    servicesSubheading:
      "Select any financial service to review eligibility checklists, required documents, FAQs, and submit a callback enquiry.",
    featuredProductsHeading: "Featured informational product listings",
    creditServiceHeading: "Discover, understand, compare, and connect",
    creditServiceSubheading:
      "Follow a clear workflow built to help you compare loan terms, calculate EMIs, and request human-assisted financial guidance.",
    calculatorHeading: "Instant EMI estimator",
    calculatorSubheading: "Model principal, interest rate, and tenure clearly before submitting an enquiry.",
    partnerHeading: "Lender disclosures & transparency",
    partnerNote:
      "Credit Help Center publishes verified informational terms and clearly distinguishes illustrative calculations from formal lender offers.",
    trustHeading: "Built around clarity and privacy-first enquiries",
    trustPillars: [
      {
        eyebrow: "Privacy-first enquiry",
        title: "No sensitive documents upfront",
        desc: "Submit a callback enquiry using only contact details and service interest—never upload PAN or Aadhaar on public lead forms.",
      },
      {
        eyebrow: "Verified math",
        title: "Standard reducing-balance calculations",
        desc: "EMI, SIP, and Fixed Deposit calculators compute live figures transparently with zero hidden assumptions.",
      },
      {
        eyebrow: "Human follow-up",
        title: "Advisory support without automated hype",
        desc: "Every enquiry is tracked cleanly by our advisory team with status updates, notes, and scheduled follow-ups.",
      },
    ],
    faqs: [
      {
        q: "Does submitting an enquiry here affect my credit score?",
        a: "No. Submitting a callback enquiry on Credit Help Center connects you with an advisor and does not trigger a credit bureau inquiry.",
      },
      {
        q: "Do I need to enter PAN or bank statements on the enquiry form?",
        a: "No. Public enquiry forms only ask for your name, contact details, city, and the service you are interested in.",
      },
      {
        q: "How is monthly EMI calculated in the estimator?",
        a: "The calculator uses the standard reducing-balance EMI formula with monthly payments. Final lender terms depend on formal verification.",
      },
      {
        q: "How does Credit Improvement consultation work?",
        a: "Our team shares structured dispute checklists—such as tracking lender NOCs or verifying account status updates—without making misleading instant score-boost promises.",
      },
    ],
    ctaBandEyebrow: "Credit Help Center support",
    ctaBandTitle: "Request a tailored callback with clear numbers",
    ctaBandDescription:
      "Speak with an advisor about personal loans, home loans, business loans, credit cards, or credit improvement consultation.",
    ctaBandPrimaryLabel: "Get Financial Assistance",
    ctaBandPrimaryHref: "/enquiry",
    footerSummary:
      "Credit Help Center helps borrowers explore loans, credit cards, and human-assisted credit guidance clearly.",
    sectionOrder: [
      "hero",
      "services",
      "featuredProducts",
      "creditServices",
      "banners",
      "calculator",
      "partners",
      "trust",
      "faqs",
      "ctaBand",
    ],
    visibleSections: {
      hero: true,
      services: true,
      featuredProducts: true,
      creditServices: true,
      banners: true,
      calculator: true,
      partners: true,
      trust: true,
      faqs: true,
      ctaBand: true,
    },
    seo: {
      metaTitle: "Credit Help Center – Compare Cards, Loans & Credit Improvement Guidance",
      metaDescription:
        "Compare personal loans, home loans, business loans, and credit cards, estimate EMIs, and submit callback enquiries with Credit Help Center.",
      canonicalUrl: "/",
      ogImage: "/credit-help-center-logo.jpg",
      noIndex: false,
    },
    updatedAt: "16 Dec 2026",
  };
}

export function createSeedHomepageState(): HomepageCmsState {
  const initial = createSeedHomepageContent();
  return {
    draft: structuredClone(initial),
    published: structuredClone(initial),
    revisions: [
      {
        id: "REV-1001",
        savedAt: "16 Dec 2026, 10:00 AM",
        actor: "Super Admin",
        summary: "Initial V1 published homepage snapshot",
        snapshot: structuredClone(initial),
      },
    ],
  };
}

export function createSeedStaffUsers(): StaffUser[] {
  const email = process.env.CHC_ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const password = process.env.CHC_ADMIN_BOOTSTRAP_PASSWORD ?? "";
  const name = process.env.CHC_ADMIN_BOOTSTRAP_NAME?.trim() || "Super Admin";
  if (!email || password.length < 8) {
    return [];
  }
  return [
    {
      id: "stf_super_01",
      name,
      email,
      passwordHash: hashPasswordScrypt(password),
      role: "SUPER_ADMIN",
      active: true,
      mfaEnabled: false,
      lastLoginAt: "Never",
      createdAt: "17 Dec 2026",
    },
  ];
}
