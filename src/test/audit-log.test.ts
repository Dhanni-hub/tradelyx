import { beforeEach, describe, expect, it, vi } from "vitest";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@/lib/db/client", () => ({ prisma: { auditLog: { create } } }));
import { audit } from "@/lib/audit/log";

describe("audit trail writes", () => {
  beforeEach(() => create.mockReset());
  it("records the actor, event, entity, metadata and request IP", async () => {
    create.mockResolvedValue({ id: "audit-row" });
    await audit({ actorId: "staff-id", action: "SIGNAL_APPROVED", entityType: "Signal", entityId: "signal-id", metadata: { from: "SUBMITTED_FOR_REVIEW", to: "APPROVED" }, ipAddress: "127.0.0.1" });
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actor: { connect: { id: "staff-id" } },
        action: "SIGNAL_APPROVED",
        entityType: "Signal",
        entityId: "signal-id",
        metadata: { from: "SUBMITTED_FOR_REVIEW", to: "APPROVED" },
        ipAddress: "127.0.0.1",
      }),
    });
  });
});
