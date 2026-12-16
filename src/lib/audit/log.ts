// Tradelyx — Audit Log helpers
// All privileged actions must be recorded here.

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";

export type AuditAction =
  | "USER_REGISTERED"
  | "USER_LOGIN"
  | "USER_LOGOUT"
  | "USER_EMAIL_VERIFIED"
  | "USER_PASSWORD_RESET"
  | "USER_DEACTIVATED"
  | "USER_REACTIVATED"
  | "USER_TEST_ACCOUNT_CHANGED"
  | "SIGNAL_CREATED"
  | "SIGNAL_UPDATED"
  | "SIGNAL_PUBLISHED"
  | "SIGNAL_COMPLETED"
  | "SIGNAL_CANCELLED"
  | "SIGNAL_SUBMITTED_FOR_REVIEW"
  | "SIGNAL_APPROVED"
  | "SIGNAL_REJECTED"
  | "SIGNAL_RETURNED"
  | "ANALYST_CREATED"
  | "ANALYST_UPDATED"
  | "ANALYST_DEACTIVATED"
  | "ANALYST_REACTIVATED"
  | "INSTRUMENT_CREATED"
  | "PLAN_PRICE_CHANGED"
  | "PLAN_DURATION_CHANGED"
  | "PLAN_VISIBILITY_CHANGED"
  | "SUBSCRIPTION_GRANTED"
  | "SUBSCRIPTION_REVOKED"
  | "SUBSCRIPTION_EXPIRED"
  | "PAYMENT_INITIALIZED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "PAYMENT_REFUNDED"
  | "ADMIN_CREATED"
  | "ADMIN_PROMOTED"
  | "ADMIN_DEACTIVATED"
  | "PERMISSION_GRANTED"
  | "PERMISSION_REVOKED"
  | "SETTING_CHANGED"
  | "NOTIFICATION_SENT"
  | "PUSH_DELIVERY_RETRY";

export interface AuditParams {
  actorId?: string;
  action: AuditAction;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

function auditData(params: AuditParams): Prisma.AuditLogCreateInput {
  return {
    actor: params.actorId ? { connect: { id: params.actorId } } : undefined,
    action: params.action,
    entityType: params.entityType ?? null,
    entityId: params.entityId ?? null,
    metadata: params.metadata
      ? (params.metadata as Prisma.InputJsonValue)
      : undefined,
    ipAddress: params.ipAddress ?? null,
  };
}

/** Write a signal audit event inside its state-change transaction. Failures roll back both. */
export async function writeAuditInTransaction(
  tx: Prisma.TransactionClient,
  params: AuditParams,
): Promise<void> {
  await tx.auditLog.create({ data: auditData(params) });
}

export async function audit(params: AuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({ data: auditData(params) });
  } catch (err) {
    // Audit failures must not break the main flow — but log to stderr
    console.error("[audit] Failed to write audit log:", err);
  }
}
