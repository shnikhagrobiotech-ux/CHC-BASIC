import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  createSeedBanners,
  createSeedCustomers,
  createSeedEnquiries,
  createSeedHomepageState,
  createSeedMedia,
  createSeedNavigation,
  createSeedPages,
  createSeedProducts,
  createSeedServices,
  createSeedSettings,
  createSeedStaffUsers,
} from "./seed-v1";
import type { AuditLogEntry, BureauReport, BureauType, DatabaseState } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "paisabazaar-db.json");

function createSeedState(): DatabaseState {
  const bureaus: Record<BureauType, BureauReport> = {
    CIBIL: {
      creditBureauType: "CIBIL",
      status: "REPORT_RECEIVED",
      score: 782,
      previousScore: 769,
      scoreBand: "Excellent",
      reportRefreshDate: "16 Dec 2026",
      nextReportDate: "16 Jan 2027",
      isValidScore: true,
      history: [
        { month: "Jul", score: 742 },
        { month: "Aug", score: 749 },
        { month: "Sep", score: 755 },
        { month: "Oct", score: 761 },
        { month: "Nov", score: 769 },
        { month: "Dec", score: 782 },
      ],
      factors: [
        {
          key: "payment_history",
          label: "On-time Payments",
          value: "100% (48/48)",
          impact: "High",
          status: "Excellent",
          tip: "Zero delayed EMIs or credit card bills in the last 48 months.",
        },
        {
          key: "credit_utilization",
          label: "Credit Card Utilization",
          value: "18%",
          impact: "High",
          status: "Excellent",
          tip: "Keeping total utilization below 30% helps credit stability.",
        },
        {
          key: "credit_age",
          label: "Credit Age",
          value: "6 yrs 4 mos",
          impact: "Medium",
          status: "Good",
          tip: "Keeping older credit cards active preserves account age.",
        },
        {
          key: "total_accounts",
          label: "Credit Mix & Accounts",
          value: "5 Active",
          impact: "Low",
          status: "Good",
          tip: "Balanced mix of revolving cards and installment loans.",
        },
        {
          key: "enquiries",
          label: "Hard Enquiries (90d)",
          value: "1 Enquiry",
          impact: "Low",
          status: "Good",
          tip: "Avoid multiple loan/card applications within short windows.",
        },
      ],
    },
    EXPERIAN: {
      creditBureauType: "EXPERIAN",
      status: "REPORT_RECEIVED",
      score: 796,
      previousScore: 788,
      scoreBand: "Excellent",
      reportRefreshDate: "16 Dec 2026",
      nextReportDate: "16 Jan 2027",
      isValidScore: true,
      history: [
        { month: "Jul", score: 765 },
        { month: "Aug", score: 771 },
        { month: "Sep", score: 779 },
        { month: "Oct", score: 783 },
        { month: "Nov", score: 788 },
        { month: "Dec", score: 796 },
      ],
      factors: [
        {
          key: "payment_history",
          label: "On-time Payments",
          value: "100%",
          impact: "High",
          status: "Excellent",
          tip: "Consistent timely repayments across reported tradelines.",
        },
        {
          key: "credit_utilization",
          label: "Credit Utilization",
          value: "16%",
          impact: "High",
          status: "Excellent",
          tip: "Well within the optimal sub-30% utilization band.",
        },
        {
          key: "credit_age",
          label: "Average Account Age",
          value: "5 yrs 9 mos",
          impact: "Medium",
          status: "Good",
          tip: "Stable long-standing accounts.",
        },
        {
          key: "total_accounts",
          label: "Open Tradelines",
          value: "5 Active",
          impact: "Low",
          status: "Good",
          tip: "Balanced secured and unsecured credit.",
        },
      ],
    },
    EQUIFAX: {
      creditBureauType: "EQUIFAX",
      status: "REPORT_RECEIVED",
      score: 774,
      previousScore: 768,
      scoreBand: "Good",
      reportRefreshDate: "16 Dec 2026",
      nextReportDate: "16 Jan 2027",
      isValidScore: true,
      history: [
        { month: "Jul", score: 748 },
        { month: "Aug", score: 752 },
        { month: "Sep", score: 758 },
        { month: "Oct", score: 763 },
        { month: "Nov", score: 768 },
        { month: "Dec", score: 774 },
      ],
      factors: [
        {
          key: "payment_history",
          label: "Repayment Track",
          value: "99.2%",
          impact: "High",
          status: "Excellent",
          tip: "Strong repayment regularity across active accounts.",
        },
        {
          key: "credit_utilization",
          label: "Revolving Utilization",
          value: "21%",
          impact: "High",
          status: "Good",
          tip: "Reducing statement balances before billing helps utilization.",
        },
        {
          key: "enquiries",
          label: "Recent Enquiries",
          value: "2 Enquiries",
          impact: "Low",
          status: "Needs Attention",
          tip: "Two checks logged in the past quarter.",
        },
      ],
    },
    HIGHMARK: {
      creditBureauType: "HIGHMARK",
      status: "REPORT_RECEIVED",
      score: 761,
      previousScore: 754,
      scoreBand: "Good",
      reportRefreshDate: "16 Dec 2026",
      nextReportDate: "16 Jan 2027",
      isValidScore: true,
      history: [
        { month: "Jul", score: 730 },
        { month: "Aug", score: 738 },
        { month: "Sep", score: 744 },
        { month: "Oct", score: 749 },
        { month: "Nov", score: 754 },
        { month: "Dec", score: 761 },
      ],
      factors: [
        {
          key: "payment_history",
          label: "On-time Payments",
          value: "100%",
          impact: "High",
          status: "Excellent",
          tip: "All reported EMIs paid on or before due date.",
        },
        {
          key: "credit_utilization",
          label: "Credit Line Usage",
          value: "22%",
          impact: "High",
          status: "Good",
          tip: "Keep card spending steady below 30%.",
        },
      ],
    },
  };

  return {
    customer: {
      customerId: "cust_demo_01",
      visitorId: "vis_demo_01",
      visitId: "visit_demo_01",
      firstName: "Demo",
      lastName: "User",
      mobileNo: "0000000000",
      emailId: "demo@example.invalid",
      panCard: "XXXXX0000X",
      dob: "1990-01-01",
      city: "Gurugram",
      pincode: "122002",
      employmentTypeId: "1",
      employerName: "Sample Organization",
      monthlyIncome: 75000,
    },
    customers: createSeedCustomers(),
    enquiries: createSeedEnquiries(),
    services: createSeedServices(),
    products: createSeedProducts(),
    banners: createSeedBanners(),
    pages: createSeedPages(),
    media: createSeedMedia(),
    navigation: createSeedNavigation(),
    settings: createSeedSettings(),
    cmsHomepage: createSeedHomepageState(),
    staffUsers: createSeedStaffUsers(),
    walletBalance: 0,
    walletTransactions: [],
    bureaus,
    disputeIssues: {
      count: 2,
      eligible: true,
      items: [
        {
          id: "disp_01",
          bureau: "CIBIL",
          customerName: "Aarav Sharma",
          account: "Demo Credit Card Account (••4821)",
          issue: "Closed add-on card still reflected as active limit",
          impact: "Sample impact preview: closed line update",
          priority: "High",
          status: "Open",
          adminNote: "Awaiting bank NOC attachment verification.",
          updatedAt: "15 Dec 2026",
        },
        {
          id: "disp_02",
          bureau: "EXPERIAN",
          customerName: "Priya Nair",
          account: "Demo Consumer Loan (••9104)",
          issue: "Duplicate hard enquiry logged on 02 Nov 2026",
          impact: "Sample impact preview: enquiry check",
          priority: "Medium",
          status: "Raised with Bureau",
          adminNote: "Dispute ID EXP-78122 submitted to Experian bureau.",
          updatedAt: "14 Dec 2026",
        },
      ],
    },
    offers: [
      {
        offerId: "off_hdfc_millennia",
        productOfferId: "po_hdfc_01",
        productType: "CC",
        subProductType: "CREDITCARD",
        segment: "BUREAU_CC_CASHBACK",
        bannerTitle: "Everyday Cashback Credit Card (Demo)",
        lenderName: "Demo Partner Bank A",
        lenderCode: "DEMO_A",
        tag: { tagText: "Illustrative", variant: "pre_approved" },
        heroTag: { text: "Demo reward schedule", variant: "v1" },
        features: [
          "Illustrative online spend cashback tiers",
          "Annual fee waiver threshold comparison",
          "Sample digital card statement cycle",
        ],
        interestOrFee: "₹1,000 + GST (Sample)",
        maxLimitOrAmount: "Up to ₹3,50,000",
        approvalChance: "Instant",
        isPreApprovedOffer: true,
      },
      {
        offerId: "off_paisaback_federal",
        productOfferId: "po_fed_02",
        productType: "CC",
        subProductType: "CREDITCARD",
        segment: "BUREAU_RUPAY_UPI",
        bannerTitle: "Credit Help Center Everyday RuPay",
        lenderName: "Demo Partner Bank B",
        lenderCode: "DEMO_B",
        tag: { tagText: "Demo Listing", variant: "pre_qualified" },
        heroTag: { text: "UPI RuPay Demo Card", variant: "v4" },
        features: [
          "Works in simulated UPI card comparison",
          "Zero joining fee illustrative terms",
          "Clear billing cycle summary",
        ],
        interestOrFee: "₹0 (Sample)",
        maxLimitOrAmount: "Up to ₹2,25,000",
        approvalChance: "Very High",
        isPreApprovedOffer: true,
      },
      {
        offerId: "off_hdfc_pl",
        productOfferId: "po_icici_pl_03",
        productType: "PL",
        subProductType: "PERSONALLOAN",
        segment: "BUREAU_PL_STD",
        bannerTitle: "Personal Installment Loan Plan (Demo)",
        lenderName: "Demo Partner Bank C",
        lenderCode: "DEMO_C",
        tag: { tagText: "Sample Quote", variant: "pre_approved" },
        heroTag: { text: "12 to 60 month sample tenures", variant: "v2" },
        features: [
          "Illustrative rates starting 10.65% p.a.",
          "Transparent amortization checklist",
          "Fixed monthly EMI preview",
        ],
        interestOrFee: "10.65% p.a.",
        maxLimitOrAmount: "Up to ₹12,00,000",
        approvalChance: "Instant",
        isPreApprovedOffer: true,
      },
      {
        offerId: "off_sbm_stepup",
        productOfferId: "po_sbm_06",
        productType: "STEPUPCARD",
        subProductType: "STEPUP",
        segment: "BUREAU_SECURED_FD",
        bannerTitle: "Credit Help Center Step-Up Secured Card",
        lenderName: "Demo Partner Bank D",
        lenderCode: "DEMO_D",
        tag: { tagText: "FD-Backed Demo", variant: "pre_approved" },
        heroTag: { text: "Secured Starter Card Guide", variant: "v4" },
        features: [
          "Illustrative credit limit backed by Fixed Deposit",
          "Low-utilization credit building tutorial",
          "Transparent zero annual fee showcase",
        ],
        interestOrFee: "₹0 Annual Fee",
        maxLimitOrAmount: "Sample ₹50,000 FD",
        approvalChance: "Instant",
        isPreApprovedOffer: true,
      },
    ],
    leads: [],
    customerLeads: [],
    finvuConsentId: "aa_cons_6a52950d_f92a_4acc",
    finvuAccounts: [
      {
        accountId: "fin_hdfc_01",
        bankName: "Demo Bank Account A",
        accountType: "SAVINGS",
        maskedAccountNumber: "XXXX-XXXX-4912",
        balance: 248560.45,
        lastSyncedAt: "16 Dec 2026, 09:40 AM",
        consentActive: true,
        transactions: [
          {
            id: "tx_1",
            date: "15 Dec 2026",
            narration: "UPI/MERCHANT/ORDER-9182",
            type: "DEBIT",
            amount: 645,
          },
          {
            id: "tx_2",
            date: "14 Dec 2026",
            narration: "NEFT/SALARY CREDIT DEC",
            type: "CREDIT",
            amount: 115000,
          },
        ],
      },
      {
        accountId: "fin_icici_02",
        bankName: "Demo Bank Account B",
        accountType: "SAVINGS",
        maskedAccountNumber: "XXXX-XXXX-8830",
        balance: 84210.0,
        lastSyncedAt: "16 Dec 2026, 09:40 AM",
        consentActive: true,
        transactions: [
          {
            id: "tx_4",
            date: "13 Dec 2026",
            narration: "SIP/INDEX FUND DEMO",
            type: "DEBIT",
            amount: 10000,
          },
        ],
      },
    ],
    invoices: [
      {
        receiptId: "CHC-INV-2026-4109",
        orderId: "ORD-771920",
        productCode: "CREDIT_HEALTH",
        productName: "Credit Health Report Subscription (Demo)",
        transactionAmount: 599,
        receiptDate: "02 Dec 2026",
        paymentMode: "UPI Demo",
        status: "Paid",
      },
    ],
    preferences: {
      whatsapp: true,
      sms: true,
      email: true,
      push: false,
      creditAlerts: true,
    },
    tickets: [
      {
        ticketId: "TKT-49201",
        category: "Credit Report",
        subject: "Update closed add-on card status",
        message: "Requested bureau refresh checklist after receiving bank NOC.",
        status: "In Review",
        createdAt: "11 Dec 2026",
      },
    ],
    devices: [
      {
        deviceId: "dev_chrome_win",
        browser: "Chrome on Windows 11",
        os: "Windows NT 10.0",
        location: "Gurugram, IN",
        lastActive: "Active now",
        current: true,
      },
    ],
    pendingOtps: {},
    auditLogs: [
      {
        id: "AUD-1002",
        actor: "CreditOps Super Admin",
        entityType: "Service",
        entityId: "srv_personal_loan",
        action: "Published Service",
        summary: "Verified and published 6 core financial services.",
        timestamp: "16 Dec 2026, 10:15 AM",
      },
      {
        id: "AUD-1001",
        actor: "CreditOps Super Admin",
        entityType: "CMS",
        entityId: "homepage",
        action: "Published Homepage",
        summary: "Published initial Credit Help Center V1 layout.",
        timestamp: "16 Dec 2026, 10:00 AM",
      },
    ],
    sessions: {},
  };
}

function hydrateDb(parsed: DatabaseState): DatabaseState {
  const seed = createSeedState();
  if (!Array.isArray(parsed.customers)) {
    parsed.customers = seed.customers;
  }
  if (!Array.isArray(parsed.enquiries)) {
    parsed.enquiries = seed.enquiries;
  }
  if (!Array.isArray(parsed.services) || parsed.services.length === 0) {
    parsed.services = seed.services;
  }
  if (!Array.isArray(parsed.products) || parsed.products.length === 0) {
    parsed.products = seed.products;
  }
  if (!Array.isArray(parsed.banners)) {
    parsed.banners = seed.banners;
  }
  if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) {
    parsed.pages = seed.pages;
  }
  if (!Array.isArray(parsed.media) || parsed.media.length === 0) {
    parsed.media = seed.media;
  }
  if (!parsed.navigation) {
    parsed.navigation = seed.navigation;
  }
  if (!parsed.settings) {
    parsed.settings = seed.settings;
  }
  if (!parsed.cmsHomepage || !parsed.cmsHomepage.published) {
    parsed.cmsHomepage = seed.cmsHomepage;
  }
  if (!Array.isArray(parsed.staffUsers)) {
    parsed.staffUsers = seed.staffUsers;
  }
  if (!Array.isArray(parsed.customerLeads)) {
    parsed.customerLeads = seed.customerLeads;
  }
  if (!Array.isArray(parsed.auditLogs)) {
    parsed.auditLogs = seed.auditLogs;
  }
  if (!parsed.disputeIssues) {
    parsed.disputeIssues = seed.disputeIssues;
  } else {
    parsed.disputeIssues.items = (parsed.disputeIssues.items ?? []).map((item, idx) => ({
      ...item,
      bureau: item.bureau ?? "CIBIL",
      customerName:
        item.customerName ??
        (parsed.customer?.firstName
          ? `${parsed.customer.firstName} ${parsed.customer.lastName}`
          : "Customer"),
      priority: item.priority ?? (idx === 0 ? "High" : "Medium"),
      status: item.status ?? "Open",
      adminNote: item.adminNote ?? "",
      updatedAt: item.updatedAt ?? "16 Dec 2026",
    }));
    parsed.disputeIssues.count = parsed.disputeIssues.items.filter(
      (i) => i.status !== "Fixed"
    ).length;
  }
  return parsed;
}

declare global {
  var __pbCloneDb: DatabaseState | undefined;
}

function loadDb(): DatabaseState {
  if (globalThis.__pbCloneDb) return globalThis.__pbCloneDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = hydrateDb(
        JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as DatabaseState
      );
      globalThis.__pbCloneDb = parsed;
      return parsed;
    }
  } catch {
    // Fallback to fresh seed if disk JSON is unreadable
  }
  const seeded = createSeedState();
  saveDb(seeded);
  return seeded;
}

export function getDb(): DatabaseState {
  return loadDb();
}

export function saveDb(next: DatabaseState): void {
  globalThis.__pbCloneDb = next;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Keep working in-memory if filesystem write fails
  }
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export function computeScoreBand(score: number): "Excellent" | "Good" | "Fair" | "Low" {
  if (score >= 780) return "Excellent";
  if (score >= 730) return "Good";
  if (score >= 670) return "Fair";
  return "Low";
}

export function appendAuditLog(
  db: DatabaseState,
  entry: Omit<AuditLogEntry, "id" | "timestamp">
): void {
  if (!Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
  }
  const now = new Date();
  const timestamp = now.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  db.auditLogs.unshift({
    id: `AUD-${Math.floor(1000 + Math.random() * 8999)}`,
    timestamp,
    ...entry,
  });
  db.auditLogs = db.auditLogs.slice(0, 500);
}
