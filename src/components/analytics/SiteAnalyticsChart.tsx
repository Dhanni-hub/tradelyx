type SiteMetricPoint = {
  day: string;
  label: string;
  newBrowsers: number;
  telegramClicks: number;
  telegramConnections: number;
};

const WIDTH = 720;
const HEIGHT = 282;
const LEFT = 48;
const RIGHT = 48;
const TOP = 20;
const BOTTOM = 42;
const PLOT_HEIGHT = HEIGHT - TOP - BOTTOM;
const PLOT_WIDTH = WIDTH - LEFT - RIGHT;

function scaleMax(value: number) {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

function pointX(index: number, length: number) {
  return LEFT + (length <= 1 ? PLOT_WIDTH / 2 : (index / (length - 1)) * PLOT_WIDTH);
}

function pointY(value: number, max: number) {
  return TOP + PLOT_HEIGHT - (value / max) * PLOT_HEIGHT;
}

function pathFor(values: number[], max: number) {
  return values.map((value, index) => `${index === 0 ? "M" : "L"}${pointX(index, values.length)},${pointY(value, max)}`).join(" ");
}

function MetricLine({
  values,
  max,
  color,
  points,
  label,
  secondary = false,
}: {
  values: number[];
  max: number;
  color: string;
  points: SiteMetricPoint[];
  label: string;
  secondary?: boolean;
}) {
  return (
    <g>
      <path d={pathFor(values, max)} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {values.map((value, index) => (
        <circle key={points[index]?.day ?? index} cx={pointX(index, values.length)} cy={pointY(value, max)} r="3.5" fill={color} stroke="#111216" strokeWidth="2">
          <title>{`${points[index]?.label ?? ""}: ${value.toLocaleString()} ${label}${secondary ? " (right axis)" : " (left axis)"}`}</title>
        </circle>
      ))}
    </g>
  );
}

export function SiteAnalyticsChart({ points }: { points: SiteMetricPoint[] }) {
  const visitMax = scaleMax(Math.max(...points.map((point) => point.newBrowsers), 0));
  const actionMax = scaleMax(Math.max(...points.flatMap((point) => [point.telegramClicks, point.telegramConnections]), 0));
  const visitValues = points.map((point) => point.newBrowsers);
  const clickValues = points.map((point) => point.telegramClicks);
  const connectionValues = points.map((point) => point.telegramConnections);
  const xLabelIndexes = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#AAB6C7]">
        <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-full bg-[#5BB8FF]" /> New browser profiles · left scale</span>
        <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-full bg-[#D6B46A]" /> Telegram link clicks · right scale</span>
        <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-full bg-[#53C78C]" /> Telegram connections · right scale</span>
      </div>
      <div className="overflow-x-auto">
        <svg className="h-[280px] min-w-[620px] w-full" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Daily new browser profiles, Telegram link clicks, and completed Telegram connections over the last 30 days. New browser profiles use the left scale; Telegram events use the right scale.">
          {[0, 0.5, 1].map((fraction) => {
            const y = TOP + PLOT_HEIGHT * fraction;
            return (
              <g key={fraction}>
                <line x1={LEFT} x2={WIDTH - RIGHT} y1={y} y2={y} stroke="rgba(255,255,255,0.09)" strokeDasharray={fraction === 1 ? undefined : "4 6"} />
                <text x={LEFT - 10} y={y + 4} textAnchor="end" fill="#8792A1" fontSize="11">{Math.round(visitMax * (1 - fraction)).toLocaleString()}</text>
                <text x={WIDTH - RIGHT + 10} y={y + 4} textAnchor="start" fill="#8792A1" fontSize="11">{Math.round(actionMax * (1 - fraction)).toLocaleString()}</text>
              </g>
            );
          })}
          <MetricLine values={visitValues} max={visitMax} color="#5BB8FF" points={points} label="new browser profiles" />
          <MetricLine values={clickValues} max={actionMax} color="#D6B46A" points={points} label="Telegram link clicks" secondary />
          <MetricLine values={connectionValues} max={actionMax} color="#53C78C" points={points} label="Telegram connections" secondary />
          {xLabelIndexes.map((index) => (
            <text key={points[index]?.day ?? index} x={pointX(index, points.length)} y={HEIGHT - 12} textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"} fill="#8792A1" fontSize="11">{points[index]?.label}</text>
          ))}
        </svg>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[#858E9A]">Each browser profile is counted once, on its first anonymous visit. This is a privacy-friendly browser estimate, not a hardware-level device count. Each axis uses its own scale.</p>
    </div>
  );
}
