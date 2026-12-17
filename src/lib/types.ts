export type BureauType = "CIBIL" | "EXPERIAN" | "EQUIFAX" | "HIGHMARK";
export type UserRole = "USER" | "ADMIN";
export type StaffRole = "SUPER_ADMIN" | "STAFF";

export interface ScoreFactor {
  key: string;
  label: string;
  value: string;
  impact: "High" | "Medium" | "Low";
  status: "Excellent" | "Good" | "Needs Attention";
  tip: string;
}

export interface BureauReport {
  creditBureauType: BureauType;
  status: "REPORT_RECEIVED" | "NO_HIT";
  score: number;
  scoreBand: "Excellent" | "Good" | "Fair" | "Low";
  previousScore: number;
  reportRefreshDate: string;
  nextReportDate: string;
  isValidScore: boolean;
  factors: ScoreFactor[];
  history: { month: string; score: number }[];
}

export interface CustomerProfile {
  customerId: string;
  visitorId: string;
  visitId: string;
  firstName: string;
  lastName: string;
  mobileNo: string;
  emailId: string;
  panCard: string;
  dob: string;
  city: string;
  pincode: string;
  employmentTypeId: "1" | "2" | "3"; // 1=Salaried, 2=Self-Employed Business, 3=Self-Employed Professional
  employerName: string;
  monthlyIncome: number;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  mobileNo: string;
  emailId: string;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  authProvider?: string;
  city: string;
  employmentType: "Salaried" | "Self-Employed Business" | "Self-Employed Professional";
  registeredAt: string;
  source: "Sign Up" | "Email OTP" | "Google OAuth" | "Enquiry" | "Seed Demo";
  status: "Active" | "Inactive";
}

export type EnquiryStatus =
  | "New"
  | "Contacted"
  | "Interested"
  | "Follow-up"
  | "Converted"
  | "Closed";

export interface EnquiryRecord {
  id: string;
  referenceNo: string;
  fullName: string;
  mobileNo: string;
  email: string;
  city: string;
  interestedService: string;
  message: string;
  consent: boolean;
  source: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  status: EnquiryStatus;
  followUpDate: string;
  internalNotes: string;
  assignedStaff: string;
  createdAt: string;
  createdAtIso?: string;
  updatedAt: string;
}

export interface SeoMeta {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogImage: string;
  noIndex: boolean;
}

export interface FinancialService {
  id: string;
  name: string;
  category: "Loans" | "Credit Cards" | "Credit Score" | "Credit Improvement" | "Investments";
  slug: string;
  icon: "credit-card" | "banknote" | "home" | "briefcase" | "gauge" | "shield-check" | "trending-up";
  featuredImage: string;
  shortDescription: string;
  detailedDescription: string;
  benefits: string[];
  eligibilityInfo: string;
  requiredDocuments: string[];
  faqs: { q: string; a: string }[];
  ctaLabel: string;
  ctaDestination: string;
  displayOrder: number;
  active: boolean;
  seo: SeoMeta;
  updatedAt: string;
}

export interface FinancialProduct {
  id: string;
  name: string;
  category: "Personal Loan" | "Business Loan" | "Home Loan" | "Credit Card" | "Secured Card";
  lenderName: string;
  lenderLogo: string;
  productImage: string;
  description: string;
  interestRateOrApr: string;
  fees: string;
  eligibilityInfo: string;
  termsAndConditions: string;
  ctaLabel: string;
  externalUrl: string;
  featured: boolean;
  active: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface BannerItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  ctaLabel: string;
  destinationUrl: string;
  highlights: string[];
  displayOrder: number;
  active: boolean;
  updatedAt: string;
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  pageType: "about" | "contact" | "privacy" | "terms" | "disclaimer" | "custom";
  summary: string;
  contentHtml: string;
  status: "draft" | "published";
  seo: SeoMeta;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  url: string;
  filename: string;
  altText: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

export interface NavDropdownItem {
  label: string;
  href: string;
  tag?: string;
  visible: boolean;
}

export interface NavHeaderMenu {
  id: string;
  label: string;
  href: string;
  visible: boolean;
  order: number;
  items: NavDropdownItem[];
}

export interface FooterColumn {
  id: string;
  title: string;
  links: { label: string; href: string; visible: boolean }[];
}

export interface NavigationConfig {
  headerMenus: NavHeaderMenu[];
  footerColumns: FooterColumn[];
  mobileLinks: { label: string; href: string; visible: boolean }[];
}

export interface GeneralSettings {
  websiteName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  businessAddress: string;
  contactNumber: string;
  whatsappNumber: string;
  supportEmail: string;
  businessHours: string;
  socialLinks: {
    linkedin: string;
    twitter: string;
    instagram: string;
  };
  footerCopyright: string;
  brandPrimaryColor: string;
  darkSurfaceColor: string;
}

export type HomepageSectionKey =
  | "hero"
  | "services"
  | "featuredProducts"
  | "creditServices"
  | "banners"
  | "calculator"
  | "partners"
  | "trust"
  | "faqs"
  | "ctaBand";

export interface HomepageContent {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaHref: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaHref: string;
  heroArtworkImage: string;
  servicesHeading: string;
  servicesSubheading: string;
  featuredProductsHeading: string;
  creditServiceHeading: string;
  creditServiceSubheading: string;
  calculatorHeading: string;
  calculatorSubheading: string;
  partnerHeading: string;
  partnerNote: string;
  trustHeading: string;
  trustPillars: { eyebrow: string; title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  ctaBandEyebrow: string;
  ctaBandTitle: string;
  ctaBandDescription: string;
  ctaBandPrimaryLabel: string;
  ctaBandPrimaryHref: string;
  footerSummary: string;
  sectionOrder: HomepageSectionKey[];
  visibleSections: Record<HomepageSectionKey, boolean>;
  seo: SeoMeta;
  updatedAt: string;
}

export interface HomepageRevision {
  id: string;
  savedAt: string;
  actor: string;
  summary: string;
  snapshot: HomepageContent;
}

export interface HomepageCmsState {
  draft: HomepageContent;
  published: HomepageContent;
  revisions: HomepageRevision[];
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: StaffRole;
  active: boolean;
  mfaEnabled: boolean;
  mfaCode?: string;
  lastLoginAt: string;
  createdAt: string;
}

export interface OfferItem {
  offerId: string;
  productOfferId: string;
  productType: "CC" | "PL" | "BL" | "HL" | "STEPUPCARD" | "CREDITHEALTH" | "INSURANCE";
  subProductType: string;
  segment: string;
  bannerTitle: string;
  lenderName: string;
  lenderCode: string;
  tag?: { tagText: string; variant: "pre_approved" | "pre_qualified" | "generic" };
  heroTag?: { text: string; variant: "v1" | "v2" | "v3" | "v4" };
  features: string[];
  interestOrFee: string;
  maxLimitOrAmount: string;
  approvalChance: "High" | "Very High" | "Instant";
  isPreApprovedOffer: boolean;
}

export interface LeadApplication {
  leadId: string;
  referenceNo: string;
  offerId: string;
  productType: string;
  bannerTitle: string;
  lenderName: string;
  amountOrLimit: string;
  status:
    | "Submitted"
    | "Under Review"
    | "In Progress"
    | "Docs Pending"
    | "Approved"
    | "Rejected";
  reviewerNote?: string;
  updatedAt?: string;
  createdAt: string;
}

export interface CustomerLead {
  id: string;
  customerName: string;
  mobileNo: string;
  city: string;
  productInterest: string;
  cibilScore: number;
  monthlyIncome: number;
  source: "Web Organic" | "ScoreFix Campaign" | "Finvu AA" | "Partner Referral";
  assignedTo: string;
  stage: "New" | "Contacted" | "Qualified" | "Converted" | "Dropped";
  notes: string;
  createdAt: string;
}

export interface DisputeFixItem {
  id: string;
  bureau: BureauType;
  customerName: string;
  account: string;
  issue: string;
  impact: string;
  priority: "High" | "Medium" | "Low";
  status: "Open" | "Raised with Bureau" | "In Progress" | "Fixed" | "Rejected";
  adminNote: string;
  updatedAt: string;
}

export interface FinvuAccount {
  accountId: string;
  bankName: string;
  accountType: "SAVINGS" | "CURRENT" | "TERM_DEPOSIT";
  maskedAccountNumber: string;
  balance: number;
  lastSyncedAt: string;
  consentActive: boolean;
  transactions: {
    id: string;
    date: string;
    narration: string;
    type: "CREDIT" | "DEBIT";
    amount: number;
  }[];
}

export interface WalletTransaction {
  id: string;
  date: string;
  title: string;
  amount: number;
  type: "CREDIT" | "DEBIT";
  status: "Settled" | "Pending";
}

export interface InvoiceRecord {
  receiptId: string;
  orderId: string;
  productCode: "CREDIT_HEALTH" | "CREDIT_ASSIST" | "CREDIT_RECTIFICATION";
  productName: string;
  transactionAmount: number;
  receiptDate: string;
  paymentMode: string;
  status: "Paid";
}

export interface CommunicationPreferences {
  whatsapp: boolean;
  sms: boolean;
  email: boolean;
  push: boolean;
  creditAlerts: boolean;
}

export interface SupportTicket {
  ticketId: string;
  category: string;
  subject: string;
  message: string;
  status: "Open" | "In Review" | "Resolved";
  adminReply?: string;
  updatedAt?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  entityType:
    | "Enquiry"
    | "Customer"
    | "Service"
    | "Product"
    | "CMS"
    | "Banner"
    | "Page"
    | "Media"
    | "Navigation"
    | "Settings"
    | "Staff"
    | "Lead"
    | "ScoreFix"
    | "Application"
    | "Support";
  entityId: string;
  action: string;
  summary: string;
  timestamp: string;
}

export interface ActiveDevice {
  deviceId: string;
  browser: string;
  os: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface DatabaseState {
  customer: CustomerProfile;
  customers: CustomerRecord[];
  enquiries: EnquiryRecord[];
  services: FinancialService[];
  products: FinancialProduct[];
  banners: BannerItem[];
  pages: CmsPage[];
  media: MediaAsset[];
  navigation: NavigationConfig;
  settings: GeneralSettings;
  cmsHomepage: HomepageCmsState;
  staffUsers: StaffUser[];
  walletBalance: number;
  walletTransactions: WalletTransaction[];
  bureaus: Record<BureauType, BureauReport>;
  disputeIssues: {
    count: number;
    eligible: boolean;
    items: DisputeFixItem[];
  };
  offers: OfferItem[];
  leads: LeadApplication[];
  customerLeads: CustomerLead[];
  finvuAccounts: FinvuAccount[];
  finvuConsentId: string;
  invoices: InvoiceRecord[];
  preferences: CommunicationPreferences;
  tickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
  devices: ActiveDevice[];
  pendingOtps: Record<string, { otp: string; mobileNo: string; role: UserRole; expiresAt: number }>;
  sessions: Record<
    string,
    {
      customerId: string;
      visitId: string;
      mobileNo: string;
      role: UserRole;
      staffRole?: StaffRole;
      staffId?: string;
      displayName?: string;
      expiresAt?: number;
      createdAt: string;
    }
  >;
}
