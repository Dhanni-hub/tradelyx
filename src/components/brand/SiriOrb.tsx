"use client";

import React, { useRef } from "react";

interface SiriOrbProps {
  size?: number;        // px diameter, default 200
  intensity?: number;  // 0–1 animation intensity, default 0.8
  animated?: boolean;  // default true
  className?: string;
}

/**
 * Siri-inspired animated orb — Tradelyx visual signature.
 * Uses CSS-only layered gradients for performance.
 * Respects prefers-reduced-motion.
 */
export function SiriOrb({
  size = 200,
  intensity = 0.8,
  animated = true,
  className = "",
}: SiriOrbProps) {
  const orbRef = useRef<HTMLDivElement>(null);

  // Adjust animation speed based on intensity
  const coreDuration = `${8 / intensity}s`;
  const midDuration = `${12 / intensity}s`;
  const breatheDuration = `${4 / intensity}s`;

  const style: React.CSSProperties = {
    width: size,
    height: size,
    minWidth: size,
    minHeight: size,
  };

  const coreStyle: React.CSSProperties = animated
    ? {
        animationDuration: `${coreDuration}, ${breatheDuration}`,
      }
    : {};

  const midStyle: React.CSSProperties = animated
    ? { animationDuration: midDuration }
    : {};

  return (
    <div
      ref={orbRef}
      className={`siri-orb ${animated ? "siri-orb-animated" : ""} ${className}`}
      style={style}
      role="img"
      aria-label="Tradelyx signal orb"
    >
      {/* Outer halo */}
      <div className="siri-orb-halo" />

      {/* Inner layered orb */}
      <div className="siri-orb-inner" style={{ borderRadius: "50%", overflow: "hidden" }}>
        <div className="siri-orb-layer siri-orb-core" style={coreStyle} />
        <div className="siri-orb-layer siri-orb-mid" style={midStyle} />
        <div className="siri-orb-layer siri-orb-glow" />
        <div className="siri-orb-layer siri-orb-edge" />
      </div>
    </div>
  );
}

/**
 * Hero-sized orb with particle ring decoration
 */
export function HeroOrb({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Outer ring particles */}
      <div
        className="absolute rounded-full"
        style={{
          width: 420,
          height: 420,
          background:
            "conic-gradient(from 0deg, transparent 0deg, rgba(74,158,255,0.15) 60deg, transparent 120deg, rgba(123,110,246,0.15) 180deg, transparent 240deg, rgba(34,211,238,0.1) 300deg, transparent 360deg)",
          animation: "orb-rotate-mid 20s linear infinite",
          borderRadius: "50%",
        }}
      />
      {/* Mid ring */}
      <div
        className="absolute rounded-full"
        style={{
          width: 360,
          height: 360,
          border: "1px solid rgba(74,158,255,0.12)",
          boxShadow: "0 0 60px rgba(74,158,255,0.08)",
          animation: "orb-breathe 5s ease-in-out infinite",
        }}
      />
      {/* Core orb */}
      <SiriOrb size={280} intensity={0.7} animated />
    </div>
  );
}
