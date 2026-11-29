import React from "react";
import {
  generateSignalChartSvg,
  generateChartAccessibilitySummary,
} from "@/lib/charts/engine";
import type { ChartInput } from "@/types";

interface SignalSetupChartProps {
  input: ChartInput;
  className?: string;
}

/**
 * Renders the deterministic SVG signal setup illustration.
 * Always includes the "Setup illustration — not live market data" label and screen-reader summary.
 */
export function SignalSetupChart({ input, className = "" }: SignalSetupChartProps) {
  const svgMarkup = generateSignalChartSvg(input);
  const summary = generateChartAccessibilitySummary(input);

  return (
    <figure className={`glass-l2 rounded-2xl p-3 sm:p-4 ${className}`}>
      <div
        className="w-full overflow-hidden rounded-xl [&_svg]:w-full [&_svg]:h-auto"
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  );
}
