import type { SignalStatus } from "@/types";

export type ReviewAction = "APPROVE" | "REJECT" | "RETURN";

export const TEAM_ROLE_PERMISSIONS = {
  ANALYST: ["signals.read", "signals.create", "signals.edit_own", "signals.submit_review", "signals.approve_own", "performance.view"],
  SENIOR_ANALYST: ["signals.read", "signals.create", "signals.edit_own", "signals.submit_review", "signals.approve_own", "performance.view"],
  REVIEWER: ["signals.read", "signals.review", "signals.approve", "signals.edit_any", "performance.view"],
  PUBLISHER: ["signals.read", "signals.publish", "signals.cancel", "performance.view"],
} as const;

export const FINAL_SIGNAL_STATUSES: SignalStatus[] = [
  "TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED", "CANCELLED", "REJECTED",
];

export const PUBLIC_SIGNAL_STATUSES: SignalStatus[] = ["ACTIVE", "TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "COMPLETED", "CANCELLED"];

export function isPublicSignalStatus(status: SignalStatus): boolean {
  return PUBLIC_SIGNAL_STATUSES.includes(status);
}

export function canTransitionSignal(from: SignalStatus, to: SignalStatus): boolean {
  const transitions: Partial<Record<SignalStatus, SignalStatus[]>> = {
    DRAFT: ["SUBMITTED_FOR_REVIEW", "CANCELLED"],
    RETURNED_FOR_CORRECTION: ["SUBMITTED_FOR_REVIEW", "CANCELLED"],
    SUBMITTED_FOR_REVIEW: ["APPROVED", "REJECTED", "RETURNED_FOR_CORRECTION", "CANCELLED"],
    APPROVED: ["ACTIVE", "CANCELLED"],
    ACTIVE: ["TP1_HIT", "TP2_HIT", "TP3_HIT", "SL_HIT", "CLOSED_MANUAL", "CANCELLED"],
  };
  return transitions[from]?.includes(to) ?? false;
}

export function mayApproveSignal(actorId: string, authorId: string, canApproveOwn = false): boolean {
  return actorId !== authorId || canApproveOwn;
}

export function requiresReviewReason(action: ReviewAction): boolean {
  return action === "REJECT" || action === "RETURN";
}
