export interface RiskReason {
  code: string;
  label: string;
  points: number;
}

export interface MerchantProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  avatarUrl: string;
  jobTitle: string;
  phone: string;
  bio: string;
  createdAt: string;
}

export interface StoreRecord {
  id: string;
  userId: number;
  name: string;
  logoUrl: string;
  tagline: string;
  about: string;
  supportPhone: string;
  supportEmail: string;
  websiteUrl: string;
  brandColor: string;
  platform: string;
  currency: string;
  defaultLanguage: string;
  webhookSecret: string;
  autoApproveBelow: number;
  autoHoldAbove: number;
  highValueThreshold: number;
  avgRtoCost: number;
  plan: 'free' | 'growth' | 'scale';
  monthlyOrderQuota: number;
  billingCycleStart: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  storeId: string;
  externalOrderId: string;
  customerName: string;
  customerPhone: string;
  normalizedPhone: string;
  shippingAddress: string;
  city: string;
  amount: number;
  itemsCount: number;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  riskReasons: RiskReason[];
  tags: string[];
  status:
    | 'approved'
    | 'pending_verification'
    | 'confirmed'
    | 'flagged'
    | 'cancelled'
    | 'rto';
  verificationToken: string;
  otpCode: string;
  verifiedAt: string | null;
  createdAt: string;
}

export interface BlacklistEntry {
  id: string;
  storeId: string;
  normalizedPhone: string;
  reason: string;
  rtoCount: number;
  createdAt: string;
}

export interface MessageLogEntry {
  id: string;
  orderId: string;
  channel: string;
  recipient: string;
  body: string;
  status: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  storeId: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface UsageSummary {
  ordersUsedThisCycle: number;
  monthlyOrderQuota: number;
  plan: 'free' | 'growth' | 'scale';
  billingCycleStart: string;
}

export interface DashboardPayload {
  profile: MerchantProfile;
  store: StoreRecord;
  orders: OrderRecord[];
  blacklist: BlacklistEntry[];
  messages: MessageLogEntry[];
  auditLogs: AuditLogEntry[];
  usage: UsageSummary;
}

export interface VerifyOrderPayload {
  storeName: string;
  storeLogoUrl: string;
  storeTagline: string;
  storeAbout: string;
  storeSupportPhone: string;
  storeWebsiteUrl: string;
  storeBrandColor: string;
  currency: string;
  defaultLanguage: string;
  order: {
    externalOrderId: string;
    customerName: string;
    customerPhone: string;
    shippingAddress: string;
    city: string;
    amount: number;
    itemsCount: number;
    status: string;
    demoOtp: string;
    verifiedAt: string | null;
  };
}
