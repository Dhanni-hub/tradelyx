// Tradelyx — Shared TypeScript Types
// This file defines all shared types used across the application

export type Role = "MEMBER" | "ADMIN" | "SUPER_ADMIN";
export type AccessTier = "FREE" | "PRO";
export type Market = "FOREX" | "CRYPTO" | "STOCKS";
export type Direction = "BUY" | "SELL";
export type EntryType = "MARKET" | "LIMIT";
export type SignalStatus = "DRAFT" | "SUBMITTED_FOR_REVIEW" | "RETURNED_FOR_CORRECTION" | "REJECTED" | "APPROVED" | "ACTIVE" | "TP1_HIT" | "TP2_HIT" | "TP3_HIT" | "SL_HIT" | "CLOSED_MANUAL" | "COMPLETED" | "CANCELLED";
export type TeamRole = "ANALYST" | "SENIOR_ANALYST" | "REVIEWER" | "PUBLISHER";
export type SignalOutcome =
  | "TP1"
  | "TP2"
  | "TP3"
  | "STOP_LOSS"
  | "BREAKEVEN"
  | "MANUALLY_CLOSED"
  | "UNRESOLVED";
export type SubscriptionStatus =
  | "ACTIVE"
  | "EXPIRED"
  | "REVOKED"
  | "REFUNDED"
  | "COMPLIMENTARY";
export type PaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "ABANDONED"
  | "REVERSED"
  | "REFUNDED";

// ─── Permission codes ──────────────────────────────────────────
export const PERMISSIONS = {
  "signals.read": "signals.read",
  "signals.create": "signals.create",
  "signals.edit_own": "signals.edit_own",
  "signals.edit_any": "signals.edit_any",
  "signals.submit_review": "signals.submit_review",
  "signals.review": "signals.review",
  "signals.approve": "signals.approve",
  "signals.approve_own": "signals.approve_own",
  "signals.publish": "signals.publish",
  "signals.cancel": "signals.cancel",
  "analysts.manage": "analysts.manage",
  "performance.view": "performance.view",
  "administrators.manage": "administrators.manage",
  "audit_logs.view": "audit_logs.view",
  SIGNALS_READ: "SIGNALS_READ",
  SIGNALS_CREATE: "SIGNALS_CREATE",
  SIGNALS_UPDATE: "SIGNALS_UPDATE",
  SIGNALS_PUBLISH: "SIGNALS_PUBLISH",
  USERS_READ: "USERS_READ",
  USERS_MANAGE: "USERS_MANAGE",
  SUBSCRIPTIONS_READ: "SUBSCRIPTIONS_READ",
  SUBSCRIPTIONS_MANAGE: "SUBSCRIPTIONS_MANAGE",
  PAYMENTS_READ: "PAYMENTS_READ",
  CONTENT_MANAGE: "CONTENT_MANAGE",
  NOTIFICATIONS_SEND: "NOTIFICATIONS_SEND",
} as const;

export type PermissionCode = keyof typeof PERMISSIONS;

// ─── Session ───────────────────────────────────────────────────
export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  avatarUrl: string | null;
  teamRole?: TeamRole | null;
}

// ─── Signal ───────────────────────────────────────────────────
export interface SignalTarget {
  level: number; // 1=TP1, 2=TP2, 3=TP3
  price: string; // Decimal as string
  hit: boolean;
  hitAt: Date | null;
}

export interface SignalSummary {
  id: string;
  market: Market;
  instrument: string; // symbol
  instrumentName: string;
  direction: Direction;
  accessTier: AccessTier;
  entryType: EntryType;
  entryPrice: string;
  entryPriceHigh: string | null;
  stopLoss: string;
  timeframe: string;
  status: SignalStatus;
  outcome: SignalOutcome;
  reason?: string | null;
  isBacktested: boolean;
  closedAt: Date | null;
  resultR: string | null;
  riskRewardRatio?: number | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  pipDecimal: number;
  targets: SignalTarget[];
}

export interface SignalDetail extends SignalSummary {
  analysis: string | null;
  cancelReason: string | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  revisionCount: number;
  latestChartSvg: string | null;
  analyst?: { displayName: string; profileImageUrl: string | null; specialisation: string; biography: string | null } | null;
  revisions?: { id: string; revisionNum: number; changeNote: string | null; createdAt: Date; authorName?: string | null }[];
}

// ─── Subscription ─────────────────────────────────────────────
export interface SubscriptionInfo {
  id: string;
  status: SubscriptionStatus;
  purchasePriceKobo: number;
  startedAt: Date;
  expiresAt: Date;
  isComplimentary: boolean;
  planName: string;
}

// ─── Plan ─────────────────────────────────────────────────────
export interface PlanInfo {
  id: string;
  code: string;
  displayName: string;
  description: string;
  priceKobo: number;
  durationDays: number;
  promoKobo: number | null;
  promoEndsAt: Date | null;
  benefits: string[];
  isPublished: boolean;
}

// ─── Paystack ─────────────────────────────────────────────────
export interface PaystackInitResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    status: "success" | "failed" | "abandoned" | "pending";
    reference: string;
    amount: number; // in kobo
    currency: string;
    customer: { email: string };
    paid_at: string;
  };
}

// ─── API responses ────────────────────────────────────────────
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── Chart engine ────────────────────────────────────────────
export interface ChartInput {
  instrument: string;
  market: Market;
  direction: Direction;
  entryType: EntryType;
  entryPrice: number;
  entryPriceHigh: number | null;
  stopLoss: number;
  targets: { level: number; price: number }[];
  timeframe: string;
  pipDecimal: number;
}
