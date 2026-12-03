import { ImageResponse } from "next/og";

export const alt = "TRADElyx — Trading Intelligence & Signals";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 86px",
        background: "#0A0A0C",
        color: "#F4F6FA",
        fontFamily: "Arial, sans-serif",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{ width: 76, height: 76, borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", background: "#111216", border: "1px solid #ffffff20" }}>
            <svg width="54" height="54" viewBox="0 0 64 64" fill="none">
              <path d="M12 17h35M29.5 17v32" stroke="#F4F6FA" strokeWidth="6" strokeLinecap="round" />
              <path d="m39 43 7-7 5 4 7-9" stroke="#D6B46A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>TRADElyx</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 57, lineHeight: 1.12, fontWeight: 700, maxWidth: 930 }}>Trading Intelligence &amp; Signals</div>
          <div style={{ fontSize: 27, lineHeight: 1.4, color: "#AAB6C7", maxWidth: 900 }}>Structured market analysis for Forex, cryptocurrency and stocks.</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 20, color: "#D6B46A", letterSpacing: 2 }}>FOREX <span style={{ color: "#657080" }}>·</span> CRYPTO <span style={{ color: "#657080" }}>·</span> STOCKS</div>
      </div>
    ),
    size,
  );
}
