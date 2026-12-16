"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { CandlestickSetupPreview } from "@/components/signals/CandlestickSetupPreview";
import { GlassCard } from "@/components/ui/GlassCard";
import type { ChartInput } from "@/types";

const INTERVAL_MS = 2000;

const DEMO_CHART: ChartInput = {
  instrument: "EURUSD", market: "FOREX", direction: "BUY", entryType: "MARKET",
  entryPrice: 1.084, entryPriceHigh: null, stopLoss: 1.081,
  targets: [{ level: 1, price: 1.09 }, { level: 2, price: 1.096 }], timeframe: "4H", pipDecimal: 4,
};

const FEATURES = [
  {
    tag: "SIGNAL WORKSPACE", title: "A setup, clearly structured.",
    description: "Review direction, timeframe, entry zone, invalidation and targets in one consistent view. Each setup illustration is tied to analyst-entered levels.",
    href: "/signals", cta: "Explore signals", visual: "chart",
  },
  {
    tag: "MARKET CONTEXT", title: "Forex, crypto and stocks together.",
    description: "Browse the supported markets from one workspace. Open a signal detail page to see its chart and the available TradingView market feed.",
    href: "/markets", cta: "Explore markets", visual: "markets",
  },
  {
    tag: "MEMBER UPDATES", title: "Updates that follow the signal.",
    description: "Members can follow published signal changes through in-app updates and connect Telegram from their account settings.",
    href: "/how-it-works", cta: "Notification options", visual: "notification",
  },
  {
    tag: "TRANSPARENT HISTORY", title: "Changes stay part of the record.",
    description: "Review signal status and recorded revisions, including when levels or outcomes change. Past results do not predict future outcomes.",
    href: "/performance", cta: "View performance", visual: "history",
  },
] as const;

function FeatureVisual({ type }: { type: (typeof FEATURES)[number]["visual"] }) {
  if (type === "chart") {
    return <div className="feature-visual-chart"><CandlestickSetupPreview input={DEMO_CHART} /><span className="feature-visual-label">Illustrative setup · not live prices</span></div>;
  }
  if (type === "notification") {
    return (
      <div className="feature-phone-wrap" aria-label="Demonstration notification preview">
        <div className="feature-phone">
          <div className="feature-phone-camera" />
          <div className="feature-notification">
            <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-bold text-[#F4F6FA]">TRADElyx · DEMO</span><span className="text-[10px] text-[#AAB6C7]">now</span></div>
            <p className="mt-2 text-sm font-semibold text-white">Signal update</p>
            <p className="mt-1 text-xs leading-relaxed text-[#B8C5D4]">EUR/USD · Forex · BUY<br />Example notification only</p>
          </div>
          <div className="feature-phone-home" />
        </div>
      </div>
    );
  }
  if (type === "history") {
    return (
      <div className="feature-history" aria-label="Illustration of a signal revision history">
        {[{ n: "Published", t: "Original levels recorded", c: "#59C990" }, { n: "Updated", t: "Revision added to history", c: "#54C5E5" }, { n: "Closed", t: "Outcome recorded", c: "#D6B46A" }].map((item, index) => (
          <div key={item.n} className="feature-history-row" style={{ animationDelay: `${index * 170}ms` }}>
            <span className="feature-history-dot" style={{ backgroundColor: item.c }} />
            <span className="min-w-0"><b className="block text-sm text-white">{item.n}</b><span className="text-xs text-[#AAB6C7]">{item.t}</span></span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="feature-markets" aria-label="Supported markets illustration">
      <div className="feature-markets-chart"><svg viewBox="0 0 340 150" role="img" aria-label="Illustrative market line chart"><path pathLength="1" d="M8 119 C42 109 53 73 85 87 S131 119 163 78 S213 58 244 69 S291 31 332 24" fill="none" stroke="#6BCBE8" strokeWidth="3" strokeLinecap="round" className="feature-line-draw" /><path d="M8 136H332M8 100H332M8 64H332M8 28H332" stroke="white" strokeOpacity=".08" /></svg></div>
      <div className="flex flex-wrap justify-center gap-2">{["FOREX", "CRYPTO", "STOCKS"].map((market) => <span key={market} className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-[11px] font-semibold tracking-wider text-[#C8D5E4]">{market}</span>)}</div>
      <span className="mt-3 text-center text-[11px] text-[#AAB6C7]">Illustrative visualization</span>
    </div>
  );
}

export function FeatureShowcase() {
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(true);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const move = useCallback((delta: number) => {
    setActive((current) => (current + delta + FEATURES.length) % FEATURES.length);
  }, []);

  useEffect(() => {
    const element = showcaseRef.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const synchronizeAutoplay = () => {
      window.clearInterval(timer);
      if (motionPreference.matches || document.hidden) return;
      timer = window.setInterval(() => setActive((current) => (current + 1) % FEATURES.length), INTERVAL_MS);
    };
    motionPreference.addEventListener("change", synchronizeAutoplay);
    document.addEventListener("visibilitychange", synchronizeAutoplay);
    synchronizeAutoplay();
    return () => {
      window.clearInterval(timer);
      motionPreference.removeEventListener("change", synchronizeAutoplay);
      document.removeEventListener("visibilitychange", synchronizeAutoplay);
    };
  }, [inView]);

  const current = FEATURES[active];
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const dx = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 48) move(dx < 0 ? 1 : -1);
    touchStartX.current = null;
  };

  return (
    <div ref={showcaseRef} className="feature-showcase">
      <div className="feature-carousel-window" role="region" aria-roledescription="carousel" aria-label="Tradelyx product features" onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }} onTouchEnd={handleTouchEnd}>
        <div className="feature-carousel-track" style={{ transform: `translate3d(-${active * 100}%, 0, 0)` }}>
          {FEATURES.map((feature, index) => (
            <article key={feature.tag} className="feature-carousel-slide" aria-hidden={active !== index} inert={active !== index}>
              <GlassCard level={2} className="feature-showcase-card grid min-h-[390px] overflow-hidden border border-white/10 bg-[#0D1017] p-5 sm:p-8 lg:min-h-[420px] lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-8">
                <div className="relative z-10 flex flex-col items-start py-2">
                  <span className="rounded-full border border-[#56C7E9]/20 bg-[#56C7E9]/[.07] px-3 py-1 text-[11px] font-bold tracking-[.16em] text-[#74D8EE]">{feature.tag}</span>
                  <h3 className="mt-5 max-w-xl text-2xl font-bold leading-tight tracking-tight text-[#F4F6FA] sm:text-3xl">{feature.title}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#AAB6C7] sm:text-base">{feature.description}</p>
                  <Link href={feature.href} tabIndex={active === index ? 0 : -1} className="glass-btn glass-btn-secondary mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold">{feature.cta}<span aria-hidden="true">→</span></Link>
                </div>
                <div className="feature-showcase-visual landing-demo-card mt-5 flex min-h-[190px] items-center justify-center rounded-2xl border border-white/[.07] bg-[#080B10] p-3 sm:min-h-[220px] lg:mt-0">
                  <FeatureVisual type={feature.visual} />
                </div>
              </GlassCard>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3" role="group" aria-label={`Feature ${active + 1} of ${FEATURES.length}`}>
          {FEATURES.map((feature, index) => <button key={feature.tag} type="button" aria-label={`Show feature ${index + 1}: ${feature.tag.toLowerCase()}`} aria-current={active === index ? "true" : undefined} onClick={() => setActive(index)} className={`feature-progress-dot ${active === index ? "is-active" : ""}`}><span className={active === index && inView ? "feature-progress-fill" : ""} /></button>)}
          <span className="ml-1 text-xs tabular-nums text-[#AAB6C7]">{String(active + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}</span>
          <span className="sr-only" aria-live="off">{current.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => move(-1)} className="feature-control" aria-label="Previous feature">←</button>
          <button type="button" onClick={() => move(1)} className="feature-control" aria-label="Next feature">→</button>
        </div>
      </div>
      <p className="mt-2 text-right text-[11px] text-[#78889A]">Auto-advances every 2 seconds</p>
    </div>
  );
}
