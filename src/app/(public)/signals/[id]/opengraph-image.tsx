import { ImageResponse } from "next/og";
import { getSignalDetail } from "@/lib/signals/queries";

export const runtime = "nodejs";
export const alt = "TRADElyx signal result";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const signal = await getSignalDetail(id, null);
  if (!signal) {
    return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", background: "#0A0A0C", color: "white", alignItems: "center", justifyContent: "center", fontSize: 56 }}>TRADElyx</div>, size);
  }

  if (signal.isLocked) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#0A0A0C", color: "#F4F6FA", fontFamily: "Arial" }}>
        <div style={{ display: "flex", color: "#D6B46A", fontSize: 28, letterSpacing: 3, marginBottom: 32 }}>TRADElyx · PRO SIGNAL</div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 74, fontWeight: 700 }}>
          <span>{signal.instrument}</span><span style={{ color: signal.direction === "BUY" ? "#45C486" : "#F07878" }}>{signal.direction}</span>
        </div>
        <div style={{ display: "flex", marginTop: 24, color: "#AAB6C7", fontSize: 32 }}>{signal.market} · {signal.timeframe} · Pro members</div>
      </div>,
      size,
    );
  }

  const closed = signal.status !== "ACTIVE";
  const result = signal.resultR === null ? "" : `${Number(signal.resultR) >= 0 ? "+" : ""}${Number(signal.resultR).toFixed(1)}R`;
  const directionColor = signal.direction === "BUY" ? "#45C486" : "#F07878";
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#0A0A0C", color: "#F4F6FA", fontFamily: "Arial" }}>
      <div style={{ display: "flex", color: "#D6B46A", fontSize: 28, letterSpacing: 3, marginBottom: 32 }}>TRADElyx · SIGNAL HISTORY</div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 74, fontWeight: 700 }}>
        <span>{signal.instrument}</span><span style={{ color: directionColor }}>{signal.direction}</span>
      </div>
      <div style={{ display: "flex", marginTop: 24, color: "#AAB6C7", fontSize: 32 }}>{signal.market} · {signal.timeframe} · {closed ? signal.outcome.replaceAll("_", " ") : "ACTIVE"}</div>
      {result && <div style={{ display: "flex", marginTop: 24, color: Number(signal.resultR) >= 0 ? "#45C486" : "#F07878", fontSize: 56, fontWeight: 700 }}>{result}</div>}
      <div style={{ display: "flex", position: "absolute", bottom: 38, color: "#87909D", fontSize: 20 }}>Educational market analysis, not financial advice.</div>
    </div>,
    size
  );
}
