import React from "react";

export function RiskDisclosure({ compact = false }: { compact?: boolean }) {
  return (
    <div className="glass-l1 rounded-xl px-4 py-3 border-l-2 border-[#E3A93B]">
      <div className="flex items-start gap-3">
        <svg
          className="shrink-0 mt-0.5 text-[#E3A93B]"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2L2 20h20L12 2z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12 10v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="17" r="1" fill="currentColor" />
        </svg>
        <p className={`text-[#AAB6C7] ${compact ? "text-xs" : "text-sm"} leading-relaxed`}>
          <strong className="text-[#E3A93B] font-semibold">Risk Disclosure: </strong>
          Trading involves significant risk of loss and is not suitable for all investors.
          Signals published on Tradelyx are for informational purposes only and do not
          constitute financial advice. Past performance is not indicative of future results.
          Never risk money you cannot afford to lose.{" "}
          {!compact && (
            <a href="/risk-disclosure" className="text-[#4A9EFF] underline underline-offset-2 hover:text-[#7B6EF6] transition-colors">
              Read full risk disclosure →
            </a>
          )}
        </p>
      </div>
    </div>
  );
}
