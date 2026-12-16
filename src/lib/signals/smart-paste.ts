import type { Direction, EntryType, Market } from "@/types";

export interface ParsedSmartSignal {
  originalText: string;
  market?: Market;
  symbol?: string;
  direction?: Direction;
  entryType?: EntryType;
  entryPrice?: string;
  entryPriceHigh?: string;
  stopLoss?: string;
  targets: Partial<Record<1 | 2 | 3, string>>;
  timeframe?: string;
  analysis?: string;
  reason?: string;
  missing: string[];
  issues: string[];
  unmappedLines: string[];
}

type Field = "market" | "symbol" | "direction" | "entry" | "entryType" | "stopLoss" | "target" | "timeframe" | "analysis" | "reason";

const NUMBERS = /(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g;
const FIELD_LABELS: Array<{ field: Field; pattern: RegExp }> = [
  { field: "market", pattern: /^(?:market|asset\s*class|market\s*type|category)$/i },
  { field: "symbol", pattern: /^(?:symbol|ticker|instrument|asset|pair|stock)$/i },
  { field: "direction", pattern: /^(?:direction|side|bias|trade\s*direction)$/i },
  { field: "entryType", pattern: /^(?:entry\s*type|order\s*type)$/i },
  { field: "entry", pattern: /^(?:entry|entry\s*price|entry\s*zone|buy\s*zone|sell\s*zone)$/i },
  { field: "stopLoss", pattern: /^(?:sl|s\s*\/\s*l|stop\s*loss|stop)$/i },
  { field: "target", pattern: /^(?:tp\s*([1-3])|target\s*([1-3])|take\s*profit\s*([1-3])|tp|targets?|take\s*profits?)$/i },
  { field: "timeframe", pattern: /^(?:time\s*frame|timeframe|tf)$/i },
  { field: "analysis", pattern: /^(?:analysis|technical\s*analysis|setup\s*analysis)$/i },
  { field: "reason", pattern: /^(?:reason|thesis|notes?)$/i },
];

function normalizeLabel(value: string) {
  return value.replace(/^[^\p{L}\p{N}]+/u, "").replace(/\s+/g, " ").trim();
}

function numbers(value: string) {
  return [...value.matchAll(NUMBERS)].map((match) => match[0].replaceAll(",", ""));
}

function normalizeMarket(value: string): Market | undefined {
  const normalized = value.toLowerCase().replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
  if (/^(forex|fx|foreign\s*exchange|currencies)$/.test(normalized)) return "FOREX";
  if (/^(crypto|cryptocurrency|cryptocurrencies|digital\s*assets)$/.test(normalized)) return "CRYPTO";
  if (/^(stocks?|equities|shares)$/.test(normalized)) return "STOCKS";
  return undefined;
}

function normalizeDirection(value: string): Direction | undefined {
  const normalized = value.toUpperCase().replace(/[^\p{L}]+/gu, " ").trim();
  if (/^(BUY|LONG|BULLISH)$/.test(normalized)) return "BUY";
  if (/^(SELL|SHORT|BEARISH)$/.test(normalized)) return "SELL";
  return undefined;
}

function findLabel(line: string) {
  const match = line.match(/^\s*(?:[-*•▪]\s*)?([^:=]{1,36})\s*[:=]\s*(.*)$/);
  if (!match) return null;
  const label = normalizeLabel(match[1]);
  for (const candidate of FIELD_LABELS) {
    const result = label.match(candidate.pattern);
    if (result) {
      const targetIndex = Number(result[1] || result[2] || result[3]);
      return { field: candidate.field, targetIndex: targetIndex || undefined, value: match[2].trim() };
    }
  }
  return null;
}

function normalizeSymbol(value: string) {
  return value.trim().replace(/[\s,;]+$/g, "").replace(/^[`"']|[`"']$/g, "").toUpperCase();
}

/** Deterministic parser for labelled analyst notes. It intentionally leaves ambiguous values unset. */
export function parseSmartSignalText(originalText: string): ParsedSmartSignal {
  const parsed: ParsedSmartSignal = {
    originalText,
    targets: {},
    missing: [],
    issues: [],
    unmappedLines: [],
  };
  const conflicts = new Set<string>();
  const lines = originalText.replace(/\r\n?/g, "\n").split("\n");
  const setValue = (key: string, value: string | undefined, assign: () => void) => {
    if (!value) return;
    if (conflicts.has(key)) return;
    const current = key === "entry"
      ? parsed.entryPrice && (parsed.entryPriceHigh ? `${parsed.entryPrice}:${parsed.entryPriceHigh}` : parsed.entryPrice)
      : key.startsWith("target")
        ? parsed.targets[Number(key.slice(6)) as 1 | 2 | 3]
        : parsed[key as keyof ParsedSmartSignal];
    if (current !== undefined && current !== value) {
      conflicts.add(key);
      if (key === "entry") {
        parsed.entryPrice = undefined;
        parsed.entryPriceHigh = undefined;
      } else if (key.startsWith("target")) {
        delete parsed.targets[Number(key.slice(6)) as 1 | 2 | 3];
      } else {
        delete (parsed as unknown as Record<string, unknown>)[key];
      }
      parsed.issues.push(`Conflicting ${key === "stopLoss" ? "stop loss" : key} values were found; that field was left blank.`);
      return;
    }
    assign();
  };

  const addNote = (field: "analysis" | "reason", first: string, nextIndex: number) => {
    const parts = [first];
    let cursor = nextIndex + 1;
    while (cursor < lines.length && lines[cursor].trim() && !findLabel(lines[cursor])) {
      parts.push(lines[cursor].trim());
      cursor += 1;
    }
    const value = parts.join(" ").trim();
    if (!value) return { consumedUntil: nextIndex };
    const max = field === "reason" ? 280 : 5000;
    if (value.length > max) {
      parsed.issues.push(`${field === "reason" ? "Reason" : "Analysis"} is longer than the form allows; it was not filled.`);
      return { consumedUntil: cursor - 1 };
    }
    setValue(field, value, () => { parsed[field] = value; });
    return { consumedUntil: cursor - 1 };
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) continue;
    const label = findLabel(line);
    if (!label) {
      const compact = line.match(/^([A-Z0-9][A-Z0-9._:/-]{1,23})\s*[-|•·]\s*(FOREX|FX|CRYPTO|STOCKS?)\s*[-|•·]\s*(BUY|SELL|LONG|SHORT)$/i);
      if (compact) {
        const symbol = normalizeSymbol(compact[1].replaceAll("/", ""));
        const market = normalizeMarket(compact[2]);
        const direction = normalizeDirection(compact[3]);
        setValue("symbol", symbol, () => { parsed.symbol = symbol; });
        setValue("market", market, () => { parsed.market = market; });
        setValue("direction", direction, () => { parsed.direction = direction; });
      } else {
        parsed.unmappedLines.push(line);
      }
      continue;
    }

    const rawValue = label.value;
    if (label.field === "analysis" || label.field === "reason") {
      const noteResult = addNote(label.field, rawValue, index);
      index = noteResult.consumedUntil;
      continue;
    }
    if (label.field === "market") {
      const value = normalizeMarket(rawValue);
      if (!value) parsed.issues.push(`Could not identify market from “${rawValue}”.`);
      setValue("market", value, () => { parsed.market = value; });
    } else if (label.field === "symbol") {
      const value = normalizeSymbol(rawValue);
      if (!/^[A-Z0-9][A-Z0-9._:/-]{1,23}$/.test(value)) parsed.issues.push("Instrument symbol format was unclear; it was not filled.");
      else setValue("symbol", value.replaceAll("/", ""), () => { parsed.symbol = value.replaceAll("/", ""); });
    } else if (label.field === "direction") {
      const value = normalizeDirection(rawValue);
      if (!value) parsed.issues.push(`Could not identify BUY or SELL direction from “${rawValue}”.`);
      setValue("direction", value, () => { parsed.direction = value; });
    } else if (label.field === "entryType") {
      const normalized = rawValue.trim().toUpperCase();
      const value = /^(LIMIT|PENDING|LIMIT\s*ORDER)$/.test(normalized) ? "LIMIT" : /^(MARKET|MARKET\s*ORDER)$/.test(normalized) ? "MARKET" : undefined;
      if (!value) parsed.issues.push(`Could not identify entry type from “${rawValue}”.`);
      setValue("entryType", value, () => { parsed.entryType = value; });
    } else if (label.field === "entry") {
      const values = numbers(rawValue);
      if (values.length === 1) setValue("entry", values[0], () => { parsed.entryPrice = values[0]; parsed.entryPriceHigh = undefined; });
      else if (values.length === 2) {
        if (!/(?:-|–|—|\/|\bto\b)/i.test(rawValue)) {
          parsed.issues.push("Entry has two prices but no clear range separator; it was not filled.");
          continue;
        }
        const sorted = values.map((value) => ({ value, numeric: Number(value) })).sort((a, b) => a.numeric - b.numeric);
        if (sorted[0].numeric === sorted[1].numeric) parsed.issues.push("Entry range contains the same value twice; it was not filled.");
        else {
          setValue("entry", `${sorted[0].value}:${sorted[1].value}`, () => { parsed.entryPrice = sorted[0].value; parsed.entryPriceHigh = sorted[1].value; });
          setValue("entryType", "LIMIT", () => { parsed.entryType = "LIMIT"; });
        }
      } else parsed.issues.push("Entry must contain one price or a two-price range; it was not filled.");
    } else if (label.field === "stopLoss") {
      const values = numbers(rawValue);
      if (values.length !== 1) parsed.issues.push("Stop loss must contain exactly one price; it was not filled.");
      else setValue("stopLoss", values[0], () => { parsed.stopLoss = values[0]; });
    } else if (label.field === "target") {
      const values = numbers(rawValue);
      const firstTarget = label.targetIndex ?? 1;
      if (!values.length || values.length + firstTarget - 1 > 3) {
        parsed.issues.push("Take-profit values could not be mapped safely to TP1–TP3.");
      } else {
        values.forEach((value, valueIndex) => {
          const level = (firstTarget + valueIndex) as 1 | 2 | 3;
          setValue(`target${level}`, value, () => { parsed.targets[level] = value; });
        });
      }
    } else if (label.field === "timeframe") {
      const value = rawValue.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^(\d+[MHDW]|\d+MIN(?:UTE)?S?|\d+H(?:OUR)?S?|\d+D(?:AY)?S?|\d+W(?:EEK)?S?)$/.test(value)) {
        parsed.issues.push(`Could not read timeframe from “${rawValue}”.`);
      } else {
        const normalized = value.replace(/MIN(?:UTE)?S?$/, "M").replace(/H(?:OUR)?S?$/, "H").replace(/D(?:AY)?S?$/, "D").replace(/W(?:EEK)?S?$/, "W");
        setValue("timeframe", normalized, () => { parsed.timeframe = normalized; });
      }
    }
  }

  if (parsed.entryPriceHigh && conflicts.has("entryType")) {
    parsed.entryPrice = undefined;
    parsed.entryPriceHigh = undefined;
    parsed.issues.push("The entry range conflicts with the stated order type; entry prices were left blank.");
  }

  const required: Array<[string, unknown]> = [
    ["Market", parsed.market],
    ["Instrument", parsed.symbol],
    ["Direction", parsed.direction],
    ["Entry", parsed.entryPrice],
    ["Stop loss", parsed.stopLoss],
    ["TP1", parsed.targets[1]],
    ["Timeframe", parsed.timeframe],
  ];
  parsed.missing = required.filter(([, value]) => value === undefined).map(([name]) => name);
  return parsed;
}
