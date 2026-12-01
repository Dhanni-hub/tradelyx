import type { Market } from "@/types";

/** Formats a signal level consistently across cards, details, and chart labels. */
export function formatSignalPrice(
  value: number | string,
  market: Market,
  symbol: string,
  pipDecimal?: number
): string {
  const price = Number(value);
  if (!Number.isFinite(price)) return "—";

  if (market === "FOREX") {
    if (symbol.includes("XAU")) return price.toFixed(pipDecimal ?? 2);
    const isYenPair = symbol.includes("JPY");
    const fallback = isYenPair ? 3 : 4;
    const digits = Math.max(isYenPair ? 2 : 4, Math.min(pipDecimal ?? fallback, isYenPair ? 3 : 5));
    return price.toFixed(digits);
  }

  const ceiling = price < 1 ? 6 : price < 100 ? 4 : 2;
  const digits = Math.max(2, Math.min(pipDecimal ?? 2, ceiling));
  return new Intl.NumberFormat("en-US", {
    useGrouping: false,
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(price);
}

export function formatRelativeUpdate(date: Date | string | null | undefined): string {
  if (!date) return "Updated time unavailable";
  const timestamp = new Date(date).getTime();
  if (!Number.isFinite(timestamp)) return "Updated time unavailable";

  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (elapsedMinutes < 1) return "Updated just now";
  if (elapsedMinutes < 60) return `Updated ${elapsedMinutes}m ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `Updated ${elapsedHours}h ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `Updated ${elapsedDays}d ago`;
}
