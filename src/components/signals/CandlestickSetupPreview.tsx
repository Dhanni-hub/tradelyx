import type { ChartInput, Market } from "@/types";

const CANDLE_SHAPES: Record<Market, readonly (readonly [number, number, number, number])[]> = {
  FOREX: [
  [-0.34, -0.22, -0.48, -0.12], [-0.22, -0.31, -0.38, -0.16],
  [-0.31, -0.08, -0.4, -0.02], [-0.08, 0.02, -0.18, 0.12],
  [0.02, 0.18, -0.04, 0.26], [0.18, 0.1, 0.02, 0.3],
  [0.1, 0.32, 0.04, 0.42], [0.32, 0.24, 0.16, 0.38],
  [0.24, 0.46, 0.18, 0.54], [0.46, 0.4, 0.31, 0.58],
  [0.4, 0.62, 0.32, 0.71], [0.62, 0.55, 0.48, 0.76],
  ],
  CRYPTO: [
    [-0.42, -0.15, -0.58, -0.04], [-0.15, 0.08, -0.24, 0.25],
    [0.08, -0.25, -0.4, 0.18], [-0.25, -0.38, -0.52, -0.1],
    [-0.38, 0.02, -0.56, 0.2], [0.02, 0.32, -0.08, 0.45],
    [0.32, 0.05, -0.13, 0.43], [0.05, 0.28, -0.02, 0.52],
    [0.28, 0.48, 0.18, 0.66], [0.48, 0.13, 0.01, 0.61],
    [0.13, 0.4, 0.04, 0.58], [0.4, 0.58, 0.26, 0.76],
  ],
  STOCKS: [
    [-0.2, -0.18, -0.33, -0.07], [-0.18, -0.03, -0.26, 0.05],
    [-0.03, 0.02, -0.11, 0.12], [0.02, -0.08, -0.16, 0.1],
    [-0.08, 0.1, -0.15, 0.22], [0.1, 0.12, 0.01, 0.21],
    [0.12, 0.19, 0.04, 0.29], [0.19, 0.14, 0.09, 0.26],
    [0.14, 0.28, 0.06, 0.37], [0.28, 0.24, 0.19, 0.38],
    [0.24, 0.35, 0.15, 0.45], [0.35, 0.41, 0.27, 0.52],
  ],
};

export function CandlestickSetupPreview({ input, compact = false }: { input: ChartInput; compact?: boolean }) {
  const levels = [input.stopLoss, input.entryPrice, ...input.targets.map((target) => target.price)];
  const domainLevels = input.entryPriceHigh === null ? levels : [...levels, input.entryPriceHigh];
  const low = Math.min(...domainLevels);
  const high = Math.max(...domainLevels);
  const span = Math.max(high - low, Math.abs(input.entryPrice) * 0.012, 0.0001);
  const plotTop = compact ? 5 : 18;
  const plotBottom = compact ? 47 : 170;
  const y = (price: number) => plotBottom - ((price - (low - span * 0.2)) / (span * 1.4)) * (plotBottom - plotTop);
  const baseline = input.entryPrice;
  const candleSpan = span * 0.78;
  const candleShape = CANDLE_SHAPES[input.market];

  return (
    <svg
      viewBox={compact ? "0 0 100 52" : "0 0 400 210"}
      role="img"
      aria-label={`${input.instrument} illustrative candlestick setup with stop loss, entry and take profit levels`}
      className="block h-auto w-full"
    >
      {!compact && <>
        <rect x="0.5" y="0.5" width="399" height="209" rx="14" fill="#0B0B0D" stroke="rgba(255,255,255,.09)" />
        {[44, 78, 112, 146].map((line) => <line key={line} x1="34" x2="386" y1={line} y2={line} stroke="rgba(255,255,255,.055)" />)}
      </>}
      {!compact && input.entryPriceHigh !== null && (
        <rect
          x="34"
          y={Math.min(y(input.entryPrice), y(input.entryPriceHigh))}
          width="352"
          height={Math.max(2, Math.abs(y(input.entryPrice) - y(input.entryPriceHigh)))}
          fill="#4A9EFF"
          fillOpacity="0.11"
        />
      )}
      {levels.map((price, index) => {
        const yy = y(price);
        const isEntry = index === 1;
        const color = index === 0 ? "#F07878" : isEntry ? "#82B8AA" : "#53C78C";
        return (
          <g key={`${index}-${price}`}>
            <line x1={compact ? 0 : 32} x2={compact ? 100 : 386} y1={yy} y2={yy} stroke={color} strokeOpacity={compact ? 0.75 : 0.88} strokeDasharray={isEntry ? "0" : "4 4"} />
            {!compact && <text x="382" y={yy - 4} textAnchor="end" fill={color} fontSize="9" fontFamily="ui-monospace, monospace">{index === 0 ? "SL" : isEntry ? "ENTRY" : `TP${index - 1}`}</text>}
          </g>
        );
      })}
      {candleShape.map(([openOffset, closeOffset, lowOffset, highOffset], index) => {
        const centerX = compact ? 6 + index * 7.7 : 48 + index * 27;
        const candleWidth = compact ? 3.8 : 12;
        const scale = input.direction === "SELL" ? -1 : 1;
        const open = baseline + openOffset * candleSpan * scale;
        const close = baseline + closeOffset * candleSpan * scale;
        const wickLow = baseline + lowOffset * candleSpan * scale;
        const wickHigh = baseline + highOffset * candleSpan * scale;
        const top = Math.min(y(open), y(close));
        const bodyHeight = Math.max(2, Math.abs(y(open) - y(close)));
        const bullish = close >= open;
        const color = bullish ? "#55C68A" : "#E77979";
        return <g key={index} className={`setup-candle ${bullish ? "setup-candle-up" : "setup-candle-down"} setup-candle-${index + 1}`} opacity={compact ? 0.88 : 1}>
          <line x1={centerX + candleWidth / 2} x2={centerX + candleWidth / 2} y1={y(wickHigh)} y2={y(wickLow)} stroke={color} strokeWidth={compact ? 1 : 1.5} />
          <rect x={centerX} y={top} width={candleWidth} height={bodyHeight} rx="1" fill={color} />
        </g>;
      })}
      {!compact && <>
        <text x="34" y="196" fill="#8A9298" fontSize="9">SETUP ILLUSTRATION · NOT LIVE MARKET DATA</text>
        <text x="386" y="196" fill="#8A9298" textAnchor="end" fontSize="9">{input.timeframe}</text>
      </>}
    </svg>
  );
}
