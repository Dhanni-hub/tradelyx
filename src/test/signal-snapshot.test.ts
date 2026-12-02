import { describe, expect, it } from "vitest";
import { createSignalRevisionSnapshot } from "@/lib/signals/snapshot";

describe("signal revision snapshots", () => {
  it("captures price levels as detached JSON values with the original status", () => {
    const targets = [{ level: 1, price: { toString: () => "1.1200" } }];
    const signal = {
      id: "signal-1", status: "ACTIVE", entryPrice: { toString: () => "1.1000" },
      entryPriceHigh: null, stopLoss: { toString: () => "1.0900" }, targets,
    };
    const snapshot = createSignalRevisionSnapshot(signal);
    targets[0].level = 2;
    expect(snapshot).toMatchObject({ id: "signal-1", status: "ACTIVE", entryPrice: "1.1000", entryPriceHigh: null, stopLoss: "1.0900", targets: [{ level: 1, price: "1.1200" }] });
  });
});
