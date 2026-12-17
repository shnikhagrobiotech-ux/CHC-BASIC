import type {
  AuditLogEntry,
  BannerItem,
  CmsPage,
  CustomerRecord,
  EnquiryRecord,
  FinancialProduct,
  FinancialService,
  GeneralSettings,
  HomepageCmsState,
  MediaAsset,
  NavigationConfig,
  StaffRole,
  StaffUser,
  SupportTicket,
} from "@/lib/types";

export type AdminModuleTab =
  | "dashboard"
  | "enquiries"
  | "customers"
  | "services"
  | "products"
  | "banks"
  | "homepage"
  | "pages"
  | "banners"
  | "navigation"
  | "media"
  | "blogs"
  | "faqs"
  | "seo"
  | "support"
  | "staff"
  | "roles"
  | "audit"
  | "settings";

export type DataScope = "ALL" | "TEAM" | "ASSIGNED" | "NONE";

export interface PermissionEntry {
  id: string;
  code: string;
  module: string;
  action: string;
  label: string;
  isSuperOnly: boolean;
}

export interface RoleEntry {
  id: string;
  code: string;
  name: string;
  description: string;
  isSystem: boolean;
  isProtected: boolean;
  active: boolean;
  enquiryScope: DataScope;
  customerScope: DataScope;
  supportScope: DataScope;
  assignedStaffCount: number;
  permissions: string[];
}

export interface StaffMemberEntry {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: StaffRole;
  primaryRoleCode: string;
  roles: { id: string; code: string; name: string }[];
  department: string;
  reportingManagerId: string;
  reportingManagerName: string;
  legacyRoleNotice: boolean;
  active: boolean;
  mfaEnabled: boolean;
  assignedEnquiryCount: number;
  assignedTicketCount: number;
  activeSessions?: {
    id: string;
    ipAddress: string;
    userAgent: string;
    createdAt: string;
    expiresAt: string;
  }[];
  lastLoginAt: string;
  createdAt: string;
}

export interface BankEntry {
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
  websiteUrl: string;
  category: string;
  isVerifiedPartner: boolean;
  active: boolean;
  displayOrder: number;
  notes: string;
  updatedAt: string;
}

export interface BlogEntry {
  id: string;
  title: string;
  slug: string;
  featuredImage: string;
  author: string;
  category: string;
  excerpt: string;
  contentHtml: string;
  status: "draft" | "pending_review" | "published" | "archived" | string;
  reviewComment?: string;
  publishedAt: string;
  seo: {
    metaTitle: string;
    metaDescription: string;
    canonicalUrl: string;
    ogImage: string;
    noIndex: boolean;
  };
  updatedAt: string;
}

export interface FaqEntry {
  id: string;
  category: string;
  serviceSlug: string;
  question: string;
  answer: string;
  displayOrder: number;
  active: boolean;
  updatedAt: string;
}

export interface OverviewMetrics {
  totalEnquiries: number;
  newEnquiries: number;
  contactedEnquiries: number;
  followUpEnquiries: number;
  convertedEnquiries: number;
  closedEnquiries: number;
  registeredCustomers: number;
  activeServices: number;
  totalServices: number;
  activeProducts: number;
  publishedPages: number;
  publishedBlogs: number;
  pendingReviewBlogs?: number;
  draftBlogs?: number;
  openTickets: number;
}

export interface AdminOverviewData {
  admin: {
    role: "ADMIN";
    staffRole: StaffRole;
    isSuperAdmin?: boolean;
    primaryRoleCode?: string;
    roleCodes?: string[];
    roleNames?: string[];
    permissions?: string[];
    enquiryScope?: DataScope;
    customerScope?: DataScope;
    supportScope?: DataScope;
    employeeId?: string;
    department?: string;
    legacyRoleNotice?: boolean;
    staffId: string;
    email: string;
    displayName: string;
    mfaEnabled: boolean;
  };
  metrics: OverviewMetrics;
  analytics: {
    enquiriesByService: { label: string; count: number }[];
    enquiriesBySource: { label: string; count: number }[];
  };
  enquiries: EnquiryRecord[];
  recentEnquiries: EnquiryRecord[];
  upcomingFollowUps: EnquiryRecord[];
  customers: CustomerRecord[];
  services: FinancialService[];
  products: FinancialProduct[];
  banks: BankEntry[];
  banners: BannerItem[];
  pages: CmsPage[];
  blogs: BlogEntry[];
  faqs: FaqEntry[];
  media: MediaAsset[];
  navigation: NavigationConfig;
  settings: GeneralSettings;
  cmsHomepage: HomepageCmsState;
  staffUsers: (Omit<StaffUser, "passwordHash"> & Partial<StaffMemberEntry>)[];
  roles?: RoleEntry[];
  allPermissions?: PermissionEntry[];
  tickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
}
