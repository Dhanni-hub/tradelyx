"use client";

import { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { parseSmartSignalText, type ParsedSmartSignal } from "@/lib/signals/smart-paste";

interface SmartSignalPasteProps {
  onApply: (parsed: ParsedSmartSignal) => string[];
}

export function SmartSignalPaste({ onApply }: SmartSignalPasteProps) {
  const [originalText, setOriginalText] = useState("");
  const [parsed, setParsed] = useState<ParsedSmartSignal | null>(null);
  const [applyWarnings, setApplyWarnings] = useState<string[]>([]);
  const [applied, setApplied] = useState(false);

  function parse(text = originalText) {
    setOriginalText(text);
    setParsed(parseSmartSignalText(text));
    setApplyWarnings([]);
    setApplied(false);
  }

  function apply() {
    if (!parsed) return;
    const warnings = onApply(parsed);
    setApplyWarnings(warnings);
    setApplied(true);
  }

  const previewRows = parsed ? [
    ["Market", parsed.market],
    ["Instrument", parsed.symbol],
    ["Direction", parsed.direction],
    ["Entry", parsed.entryPrice ? `${parsed.entryPrice}${parsed.entryPriceHigh ? ` – ${parsed.entryPriceHigh}` : ""}` : undefined],
    ["Stop loss", parsed.stopLoss],
    ["TP1", parsed.targets[1]],
    ["TP2", parsed.targets[2]],
    ["TP3", parsed.targets[3]],
    ["Timeframe", parsed.timeframe],
    ["Analyst notes", parsed.analysis],
    ["Reason", parsed.reason],
  ] as const : [];

  return (
    <GlassCard level={1} className="space-y-4 border border-white/10 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#D6B46A]/20 bg-[#D6B46A]/[0.08] text-[#E6C77F]" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4"><path d="M8 7h11M8 12h11M8 17h7"/><path d="M4 7h.01M4 12h.01M4 17h.01"/></svg>
        </span>
        <div>
          <h2 className="text-sm font-semibold text-[#F4F6FA]">Smart signal paste</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#AAB6C7]">Paste labelled analyst notes. Review what was recognized, then apply it to the draft form. This never saves or publishes a signal.</p>
        </div>
      </div>

      <textarea
        value={originalText}
        onChange={(event) => { setOriginalText(event.target.value); setParsed(null); setApplied(false); }}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData("text");
          if (pasted) {
            event.preventDefault();
            const input = event.currentTarget;
            const before = input.value.slice(0, input.selectionStart);
            const after = input.value.slice(input.selectionEnd);
            parse(`${before}${pasted}${after}`);
          }
        }}
        aria-label="Paste original signal text"
        placeholder={'Market: Forex\nSymbol: EURUSD\nDirection: BUY\nEntry: 1.0800 - 1.0820\nSL: 1.0750\nTP1: 1.0900\nTimeframe: 4H'}
        className="input-glass min-h-32 w-full resize-y rounded-xl p-3 text-sm leading-relaxed"
      />

      <div className="flex flex-wrap gap-2">
        <GlassButton type="button" variant="secondary" size="sm" icon="search" onClick={() => parse()} disabled={!originalText.trim()}>
          Parse preview
        </GlassButton>
        {parsed && <GlassButton type="button" variant="gold" size="sm" icon="check" onClick={apply} disabled={!previewRows.some(([, value]) => Boolean(value))}>
          Apply recognized values
        </GlassButton>}
      </div>

      {parsed && (
        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {previewRows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#929BA7]">{label}</p>
                <p className={`mt-1 break-words text-sm ${value ? "text-[#F4F6FA]" : "text-[#727A86]"}`}>{value ?? "Not found"}</p>
              </div>
            ))}
          </div>

          {parsed.missing.length > 0 && <p className="text-xs leading-relaxed text-[#D8C28E]">Still needed: {parsed.missing.join(", ")}.</p>}
          {parsed.issues.length > 0 && <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#F0B28A]">{parsed.issues.map((issue, index) => <li key={`${issue}-${index}`}>{issue}</li>)}</ul>}
          {parsed.unmappedLines.length > 0 && (
            <details className="rounded-xl border border-white/10 bg-black/15 p-3">
              <summary className="cursor-pointer text-xs font-semibold text-[#BFC6CF]">Unmapped lines ({parsed.unmappedLines.length})</summary>
              <pre className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#929BA7]">{parsed.unmappedLines.join("\n")}</pre>
            </details>
          )}
          {applyWarnings.length > 0 && <ul className="list-disc space-y-1 pl-5 text-xs text-[#F0B28A]">{applyWarnings.map((warning, index) => <li key={`${warning}-${index}`}>{warning}</li>)}</ul>}
          {applied && applyWarnings.length === 0 && <p role="status" className="text-xs font-medium text-[#8DE0B2]">Recognized values were applied to the form. Review them before saving the draft.</p>}
        </div>
      )}
    </GlassCard>
  );
}
