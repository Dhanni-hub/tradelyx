// Tradelyx — SVG Signal Chart Engine
// Generates deterministic setup illustrations from admin-entered signal values.
// NEVER creates synthetic candles or implies live/historical market data.

import type { ChartInput } from "@/types";
import { formatSignalPrice } from "@/lib/signals/format-price";

interface ChartDimensions {
  width: number;
  height: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
}

const DEFAULT_DIMS: ChartDimensions = {
  width: 800,
  height: 500,
  paddingTop: 60,
  paddingRight: 120,
  paddingBottom: 60,
  paddingLeft: 80,
};

// Design tokens for the chart
const CHART_COLORS = {
  bg: "#0a1628",
  bgGlass: "rgba(255,255,255,0.03)",
  grid: "rgba(255,255,255,0.06)",
  text: "#AAB6C7",
  textBright: "#F4F6FA",
  entry: "#4A9EFF",
  entryBg: "rgba(74,158,255,0.1)",
  stopLoss: "#DC6868",
  slBg: "rgba(220,104,104,0.1)",
  tp: "#16A36A",
  tpBg: "rgba(22,163,106,0.08)",
  buyArrow: "#16A36A",
  sellArrow: "#DC6868",
  gold: "#D6B46A",
  rangeBand: "rgba(74,158,255,0.06)",
  disclaimer: "#6B7280",
};

export function generateSignalChartSvg(input: ChartInput): string {
  const dims = DEFAULT_DIMS;
  const { width, height, paddingTop, paddingRight, paddingBottom, paddingLeft } = dims;
  const plotW = width - paddingLeft - paddingRight;
  const plotH = height - paddingTop - paddingBottom;

  // Collect all price levels for scaling
  const allPrices = [
    input.entryPrice,
    input.entryPriceHigh ?? input.entryPrice,
    input.stopLoss,
    ...input.targets.map((t) => t.price),
  ];
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const priceRange = maxPrice - minPrice;
  const padding = priceRange * 0.25; // 25% padding above/below
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const chartRange = chartMax - chartMin;

  function priceToY(price: number): number {
    return paddingTop + plotH - ((price - chartMin) / chartRange) * plotH;
  }

  const isBuy = input.direction === "BUY";
  const entryY = priceToY(input.entryPrice);
  const entryHighY = input.entryPriceHigh ? priceToY(input.entryPriceHigh) : null;
  const slY = priceToY(input.stopLoss);
  const tpYs = input.targets.map((t) => ({
    level: t.level,
    price: t.price,
    y: priceToY(t.price),
  }));

  // R:R calculation
  const entryRef = input.entryPrice;
  const slDist = Math.abs(entryRef - input.stopLoss);
  const rrLabels = input.targets.map((t) => {
    const tpDist = Math.abs(t.price - entryRef);
    const rr = slDist > 0 ? (tpDist / slDist).toFixed(1) : "—";
    return { level: t.level, rr };
  });

  // Grid lines (5 horizontal)
  const gridLines: number[] = [];
  for (let i = 0; i <= 4; i++) {
    gridLines.push(paddingTop + (plotH / 4) * i);
  }

  const lines: string[] = [];

  // ── Background ─────────────────────────────────────────────────
  lines.push(`<rect width="${width}" height="${height}" fill="${CHART_COLORS.bg}" rx="16"/>`);

  // Glass overlay
  lines.push(`<rect x="1" y="1" width="${width - 2}" height="${height - 2}" fill="${CHART_COLORS.bgGlass}" rx="15"/>`);

  // ── Grid ───────────────────────────────────────────────────────
  gridLines.forEach((y) => {
    lines.push(`<line x1="${paddingLeft}" y1="${y}" x2="${width - paddingRight}" y2="${y}" stroke="${CHART_COLORS.grid}" stroke-dasharray="4,4" stroke-width="1"/>`);
  });

  // Vertical center line
  const centerX = paddingLeft + plotW / 2;
  lines.push(`<line x1="${centerX}" y1="${paddingTop}" x2="${centerX}" y2="${height - paddingBottom}" stroke="${CHART_COLORS.grid}" stroke-dasharray="4,4" stroke-width="1"/>`);

  // ── Stop Loss Zone ─────────────────────────────────────────────
  const slZoneTop = isBuy ? slY : entryY;
  const slZoneBottom = isBuy ? entryY : slY;
  lines.push(`<rect x="${paddingLeft}" y="${slZoneTop}" width="${plotW}" height="${Math.abs(slZoneBottom - slZoneTop)}" fill="${CHART_COLORS.slBg}"/>`);

  // ── TP Zones ───────────────────────────────────────────────────
  if (tpYs.length > 0) {
    const lowestTP = isBuy ? Math.min(...tpYs.map((t) => t.y)) : Math.max(...tpYs.map((t) => t.y));
    const tpZoneTop = isBuy ? lowestTP : entryY;
    const tpZoneBottom = isBuy ? entryY : lowestTP;
    lines.push(`<rect x="${paddingLeft}" y="${tpZoneTop}" width="${plotW}" height="${Math.abs(tpZoneBottom - tpZoneTop)}" fill="${CHART_COLORS.tpBg}"/>`);
  }

  // ── Entry range band (for LIMIT range) ─────────────────────────
  if (entryHighY !== null) {
    const rangeTop = Math.min(entryY, entryHighY);
    const rangeH = Math.abs(entryY - entryHighY);
    lines.push(`<rect x="${paddingLeft}" y="${rangeTop}" width="${plotW}" height="${rangeH}" fill="${CHART_COLORS.rangeBand}"/>`);
  }

  // ── Stop Loss Line ─────────────────────────────────────────────
  lines.push(`<line x1="${paddingLeft}" y1="${slY}" x2="${width - paddingRight}" y2="${slY}" stroke="${CHART_COLORS.stopLoss}" stroke-width="1.5" stroke-dasharray="6,3"/>`);
  lines.push(`<text x="${width - paddingRight + 6}" y="${slY + 4}" fill="${CHART_COLORS.stopLoss}" font-size="11" font-family="Inter,system-ui,sans-serif" font-weight="600">SL</text>`);
  lines.push(`<text x="${width - paddingRight + 6}" y="${slY + 16}" fill="${CHART_COLORS.stopLoss}" font-size="10" font-family="monospace">${formatSignalPrice(input.stopLoss, input.market, input.instrument, input.pipDecimal)}</text>`);

  // ── Entry Line ────────────────────────────────────────────────
  lines.push(`<line x1="${paddingLeft}" y1="${entryY}" x2="${width - paddingRight}" y2="${entryY}" stroke="${CHART_COLORS.entry}" stroke-width="2"/>`);
  lines.push(`<text x="${width - paddingRight + 6}" y="${entryY + 4}" fill="${CHART_COLORS.entry}" font-size="11" font-family="Inter,system-ui,sans-serif" font-weight="600">ENTRY</text>`);
  lines.push(`<text x="${width - paddingRight + 6}" y="${entryY + 16}" fill="${CHART_COLORS.entry}" font-size="10" font-family="monospace">${formatSignalPrice(input.entryPrice, input.market, input.instrument, input.pipDecimal)}</text>`);

  if (entryHighY !== null && input.entryPriceHigh) {
    lines.push(`<line x1="${paddingLeft}" y1="${entryHighY}" x2="${width - paddingRight}" y2="${entryHighY}" stroke="${CHART_COLORS.entry}" stroke-width="1" stroke-dasharray="3,3" opacity="0.7"/>`);
    lines.push(`<text x="${paddingLeft - 6}" y="${entryHighY + 4}" fill="${CHART_COLORS.entry}" font-size="10" font-family="monospace" text-anchor="end" opacity="0.7">${formatSignalPrice(input.entryPriceHigh, input.market, input.instrument, input.pipDecimal)}</text>`);
  }

  // ── TP Lines ──────────────────────────────────────────────────
  const tpColors = ["#16A36A", "#22d87a", "#4ade80"];
  tpYs.forEach((tp, i) => {
    const color = tpColors[i] ?? "#16A36A";
    const rrInfo = rrLabels.find((r) => r.level === tp.level);
    lines.push(`<line x1="${paddingLeft}" y1="${tp.y}" x2="${width - paddingRight}" y2="${tp.y}" stroke="${color}" stroke-width="1.5" stroke-dasharray="6,3"/>`);
    lines.push(`<text x="${width - paddingRight + 6}" y="${tp.y + 4}" fill="${color}" font-size="11" font-family="Inter,system-ui,sans-serif" font-weight="600">TP${tp.level}</text>`);
    lines.push(`<text x="${width - paddingRight + 6}" y="${tp.y + 16}" fill="${color}" font-size="10" font-family="monospace">${formatSignalPrice(tp.price, input.market, input.instrument, input.pipDecimal)}</text>`);
    if (rrInfo) {
      lines.push(`<text x="${width - paddingRight + 6}" y="${tp.y + 28}" fill="${CHART_COLORS.gold}" font-size="9" font-family="Inter,system-ui,sans-serif">1:${rrInfo.rr}</text>`);
    }
  });

  // ── Direction arrow ───────────────────────────────────────────
  const arrowX = paddingLeft + plotW * 0.5;
  const arrowColor = isBuy ? CHART_COLORS.buyArrow : CHART_COLORS.sellArrow;
  const arrowDir = isBuy ? -1 : 1; // -1 = up for BUY
  const arrowBaseY = entryY;
  const arrowTipY = arrowBaseY + arrowDir * 40;
  lines.push(`<defs><marker id="arrowhead" markerWidth="8" markerHeight="6" refX="4" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${arrowColor}"/></marker></defs>`);
  lines.push(`<line x1="${arrowX}" y1="${arrowBaseY}" x2="${arrowX}" y2="${arrowTipY}" stroke="${arrowColor}" stroke-width="2.5" marker-end="url(#arrowhead)"/>`);

  // Direction label
  lines.push(`<rect x="${arrowX - 22}" y="${arrowTipY + (isBuy ? -26 : 6)}" width="44" height="20" rx="10" fill="${arrowColor}" opacity="0.9"/>`);
  lines.push(`<text x="${arrowX}" y="${arrowTipY + (isBuy ? -13 : 19)}" fill="white" font-size="11" font-family="Inter,system-ui,sans-serif" font-weight="700" text-anchor="middle">${input.direction}</text>`);

  // ── Header ─────────────────────────────────────────────────────
  // Instrument + market
  lines.push(`<text x="${paddingLeft}" y="30" fill="${CHART_COLORS.textBright}" font-size="18" font-family="Inter,system-ui,sans-serif" font-weight="700">${input.instrument}</text>`);
  lines.push(`<text x="${paddingLeft + 120}" y="30" fill="${CHART_COLORS.text}" font-size="13" font-family="Inter,system-ui,sans-serif">${input.market}</text>`);

  // Timeframe badge
  lines.push(`<rect x="${width - paddingRight - 80}" y="14" width="68" height="22" rx="11" fill="rgba(74,158,255,0.15)" stroke="rgba(74,158,255,0.3)" stroke-width="1"/>`);
  lines.push(`<text x="${width - paddingRight - 46}" y="28" fill="${CHART_COLORS.entry}" font-size="11" font-family="Inter,system-ui,sans-serif" font-weight="600" text-anchor="middle">${input.timeframe}</text>`);

  // Entry type
  lines.push(`<text x="${paddingLeft}" y="46" fill="${CHART_COLORS.text}" font-size="11" font-family="Inter,system-ui,sans-serif">${input.entryType} ORDER</text>`);

  // ── Disclaimer ────────────────────────────────────────────────
  const disclaimerY = height - 16;
  lines.push(`<line x1="${paddingLeft}" y1="${height - paddingBottom + 10}" x2="${width - paddingRight}" y2="${height - paddingBottom + 10}" stroke="${CHART_COLORS.grid}" stroke-width="1"/>`);
  lines.push(`<text x="${width / 2}" y="${disclaimerY}" fill="${CHART_COLORS.disclaimer}" font-size="10" font-family="Inter,system-ui,sans-serif" text-anchor="middle" font-style="italic">Setup illustration — not live market data</text>`);

  // ── Border ────────────────────────────────────────────────────
  lines.push(`<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="rgba(255,255,255,0.08)" rx="15.5"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Signal setup illustration for ${input.instrument} ${input.direction} — not live market data">
  ${lines.join("\n  ")}
</svg>`;
}

/** Summary text for accessibility (screen readers) */
export function generateChartAccessibilitySummary(input: ChartInput): string {
  const price = (value: number) => formatSignalPrice(value, input.market, input.instrument, input.pipDecimal);
  const tpList = input.targets
    .map((t) => `TP${t.level} at ${price(t.price)}`)
    .join(", ");
  return `${input.instrument} ${input.market} ${input.direction} signal setup. Entry: ${price(input.entryPrice)}. Stop loss: ${price(input.stopLoss)}. Targets: ${tpList}. Timeframe: ${input.timeframe}. This is a setup illustration, not live market data.`;
}
