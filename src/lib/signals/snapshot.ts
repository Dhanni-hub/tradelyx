export interface RevisionSnapshotSource {
  entryPrice: { toString(): string };
  entryPriceHigh: { toString(): string } | null;
  stopLoss: { toString(): string };
  targets: { level: number; price: { toString(): string } }[];
  [key: string]: unknown;
}

/** Detaches level values into a JSON-safe historical snapshot. */
export function createSignalRevisionSnapshot<T extends RevisionSnapshotSource>(signal: T): Record<string, unknown> {
  return {
    ...signal,
    entryPrice: signal.entryPrice.toString(),
    entryPriceHigh: signal.entryPriceHigh?.toString() ?? null,
    stopLoss: signal.stopLoss.toString(),
    targets: signal.targets.map((target) => ({ level: target.level, price: target.price.toString() })),
  };
}
