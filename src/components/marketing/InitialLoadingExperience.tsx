"use client";

import { useEffect, useRef, type AnimationEvent } from "react";
import { ThreeMarketScene } from "@/components/marketing/ThreeMarketScene";

const INTRO_KEY = "tradelyx:first-visit-intro:v1";

export function InitialLoadingExperience() {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    try {
      if (window.sessionStorage.getItem(INTRO_KEY)) return;
      window.sessionStorage.setItem(INTRO_KEY, "seen");
    } catch {
      return;
    }

    let cancelled = false;
    let minimumDisplayTimer: number | undefined;
    overlay.hidden = false;
    overlay.dataset.phase = "loading";
    const pageReady = document.readyState === "complete"
      ? Promise.resolve()
      : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const minimumDisplay = new Promise<void>((resolve) => {
      minimumDisplayTimer = window.setTimeout(resolve, 760);
    });

    void Promise.all([pageReady, fontsReady, minimumDisplay]).then(() => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (!cancelled && overlayRef.current) overlayRef.current.dataset.phase = "exit";
        });
      });
    });

    return () => {
      cancelled = true;
      if (minimumDisplayTimer) window.clearTimeout(minimumDisplayTimer);
    };
  }, []);

  const finish = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.currentTarget.dataset.phase !== "exit") return;
    event.currentTarget.hidden = true;
    event.currentTarget.dataset.phase = "idle";
  };

  return (
    <div ref={overlayRef} className="first-visit-loader" data-phase="idle" hidden onAnimationEnd={finish}>
      <ThreeMarketScene variant="loader" className="first-visit-three" />
      <div className="first-visit-loader-content" role="status" aria-live="polite" aria-label="Preparing Tradelyx">
        <div className="first-visit-wordmark" aria-label="TRADElyx">
          <span aria-hidden="true" className="first-visit-mark" />
          <span>TRADE</span><span className="first-visit-wordmark-tail">lyx</span>
        </div>
        <p className="first-visit-message">A clearer view of the markets is on its way.</p>
        <div className="first-visit-progress" aria-hidden="true"><span /></div>
        <button type="button" className="first-visit-skip" onClick={(event) => { event.currentTarget.closest(".first-visit-loader")?.setAttribute("data-phase", "exit"); }}>Skip intro</button>
      </div>
    </div>
  );
}
