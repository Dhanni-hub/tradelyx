import { describe, expect, it } from "vitest";
import { canTransitionSignal, isPublicSignalStatus, mayApproveSignal, requiresReviewReason, TEAM_ROLE_PERMISSIONS } from "@/lib/signals/workflow";

describe("signal review workflow", () => {
  it("allows only the defined review and publication transitions", () => {
    expect(canTransitionSignal("DRAFT", "SUBMITTED_FOR_REVIEW")).toBe(true);
    expect(canTransitionSignal("SUBMITTED_FOR_REVIEW", "APPROVED")).toBe(true);
    expect(canTransitionSignal("APPROVED", "ACTIVE")).toBe(true);
    expect(canTransitionSignal("DRAFT", "ACTIVE")).toBe(false);
    expect(canTransitionSignal("REJECTED", "ACTIVE")).toBe(false);
    expect(canTransitionSignal("TP1_HIT", "CANCELLED")).toBe(false);
  });

  it("requires the own-approval permission and requires reasons for rejection or correction", () => {
    expect(mayApproveSignal("author", "author")).toBe(false);
    expect(mayApproveSignal("author", "author", true)).toBe(true);
    expect(mayApproveSignal("reviewer", "author")).toBe(true);
    expect(requiresReviewReason("REJECT")).toBe(true);
    expect(requiresReviewReason("RETURN")).toBe(true);
    expect(requiresReviewReason("APPROVE")).toBe(false);
  });

  it("keeps team roles least-privileged by default", () => {
    expect(TEAM_ROLE_PERMISSIONS.ANALYST).toContain("signals.submit_review");
    expect(TEAM_ROLE_PERMISSIONS.ANALYST).not.toContain("signals.approve");
    expect(TEAM_ROLE_PERMISSIONS.REVIEWER).toContain("signals.approve");
    expect(TEAM_ROLE_PERMISSIONS.REVIEWER).not.toContain("signals.publish");
    expect(TEAM_ROLE_PERMISSIONS.PUBLISHER).toContain("signals.publish");
    expect(TEAM_ROLE_PERMISSIONS.PUBLISHER).not.toContain("signals.approve");
  });

  it("does not make internal workflow states publicly visible", () => {
    expect(isPublicSignalStatus("ACTIVE")).toBe(true);
    expect(isPublicSignalStatus("CANCELLED")).toBe(true);
    expect(isPublicSignalStatus("DRAFT")).toBe(false);
    expect(isPublicSignalStatus("SUBMITTED_FOR_REVIEW")).toBe(false);
    expect(isPublicSignalStatus("APPROVED")).toBe(false);
  });
});
