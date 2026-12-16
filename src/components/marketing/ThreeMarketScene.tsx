"use client";

import { useEffect, useRef } from "react";

type ThreeMarketSceneProps = { variant?: "hero" | "loader" | "background"; className?: string };

const DATA = [
  { x: -7.6, y: -1.1, h: 1.25, up: true, phase: .1 }, { x: -6.45, y: -.15, h: 1.7, up: false, phase: 1.4 },
  { x: -5.3, y: -.55, h: 2.2, up: true, phase: 2.6 }, { x: -4.15, y: .65, h: 1.35, up: true, phase: .8 },
  { x: -3, y: .1, h: 2.25, up: false, phase: 2.1 }, { x: -1.85, y: 1.05, h: 1.5, up: true, phase: 3.7 },
  { x: -.7, y: .35, h: 2.65, up: false, phase: 1.1 }, { x: .45, y: 1.55, h: 1.55, up: true, phase: 4.3 },
  { x: 1.6, y: 1.05, h: 2.2, up: true, phase: 2.8 }, { x: 2.75, y: 2, h: 1.35, up: false, phase: .5 },
  { x: 3.9, y: 1.45, h: 2.1, up: true, phase: 3.2 }, { x: 5.05, y: 2.35, h: 1.5, up: false, phase: 1.8 },
  { x: 6.2, y: 1.9, h: 2.35, up: true, phase: 4.8 }, { x: 7.35, y: 2.85, h: 1.25, up: true, phase: 2.3 },
];

export function ThreeMarketScene({ variant = "hero", className = "" }: ThreeMarketSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let disposed = false;
    let renderer: import("three").WebGLRenderer | undefined;
    let frame = 0;
    let resizeObserver: ResizeObserver | undefined;
    let intersectionObserver: IntersectionObserver | undefined;
    let stopAnimation = () => {};
    let restartAnimation = () => {};
    let disposeScene = () => {};
    let setupStarted = false;

    const setup = async () => {
      try {
        const THREE = await import("three");
        if (disposed) return;
        const isMobile = window.matchMedia("(max-width: 767px)").matches;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: !isMobile,
          powerPreference: "low-power",
          failIfMajorPerformanceCaveat: false,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.35));
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(38, 1, .1, 80);
        camera.position.set(0, 0, variant === "background" ? (isMobile ? 27 : 20) : 22);
        scene.add(new THREE.AmbientLight(0xb8d8ea, 1.1));
        const keyLight = new THREE.DirectionalLight(0xe8f6ff, 2.1);
        keyLight.position.set(-5, 9, 12);
        scene.add(keyLight);

        const marketGroup = new THREE.Group();
        scene.add(marketGroup);
        marketGroup.rotation.x = -.16;
        if (variant === "background") marketGroup.scale.set(isMobile ? .64 : .98, isMobile ? .72 : .88, 1);
        const candleGeometry = new THREE.BoxGeometry(.48, 1, .56);
        const wickGeometry = new THREE.BoxGeometry(.055, 1, .075);
        const candles: Array<{
          body: import("three").Mesh;
          glow: import("three").Mesh;
          wick: import("three").Mesh;
          baseY: number;
          baseHeight: number;
          phase: number;
          speed: number;
        }> = [];
        const candleCount = isMobile ? 10 : DATA.length;

        for (let i = 0; i < candleCount; i++) {
          const point = DATA[i];
          const color = point.up ? 0x41e59a : 0xff536a;
          const material = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: variant === "loader" ? .62 : variant === "background" ? .27 : .4,
            metalness: .22,
            roughness: .28,
          });
          const glowMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .12, depthWrite: false });
          const wickMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8 });
          const body = new THREE.Mesh(candleGeometry, material);
          const glow = new THREE.Mesh(candleGeometry, glowMaterial);
          const wick = new THREE.Mesh(wickGeometry, wickMaterial);
          const x = point.x * (isMobile ? 1.05 : 1);
          const baseHeight = point.h;
          const baseY = point.y - baseHeight / 2;
          body.position.set(x, baseY + baseHeight / 2, 0);
          body.scale.y = baseHeight;
          glow.position.copy(body.position);
          glow.scale.set(1.7, baseHeight * 1.48, 1.7);
          wick.position.set(x, baseY + baseHeight / 2, -.04);
          wick.scale.y = baseHeight + .62;
          marketGroup.add(glow, wick, body);
          candles.push({ body, glow, wick, baseY, baseHeight, phase: point.phase, speed: .55 + (i % 5) * .12 });
        }

        const gridMaterial = new THREE.LineBasicMaterial({ color: 0x86aac1, transparent: true, opacity: .13 });
        const gridPoints: import("three").Vector3[] = [];
        for (let y = -3; y <= 4; y += 1.4) {
          gridPoints.push(new THREE.Vector3(-9, y, -1.2), new THREE.Vector3(9, y, -1.2));
        }
        const gridGeometry = new THREE.BufferGeometry().setFromPoints(gridPoints);
        scene.add(new THREE.LineSegments(gridGeometry, gridMaterial));
        disposeScene = () => {
          scene.traverse((object) => {
            if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.LineSegments)) return;
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => material.dispose());
          });
        };

        const resize = () => {
          if (!renderer || disposed) return;
          const { width, height } = container.getBoundingClientRect();
          if (width < 1 || height < 1) return;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          if (reducedMotion) renderer.render(scene, camera);
        };
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);
        resize();

        const render = (now: number) => {
          if (disposed || !renderer) return;
          const seconds = now * .001;
          marketGroup.rotation.y = Math.sin(seconds * .19) * .1;
          marketGroup.rotation.z = Math.sin(seconds * .13) * .018;
          for (const candle of candles) {
            const wave = Math.sin(seconds * candle.speed + candle.phase);
            const height = candle.baseHeight * (1 + wave * .085);
            candle.body.scale.y = height;
            candle.body.position.y = candle.baseY + height / 2 + wave * .06;
            candle.glow.scale.y = height * 1.48;
            candle.glow.position.y = candle.body.position.y;
            candle.wick.position.y = candle.body.position.y;
            candle.wick.scale.y = height + .62;
          }
          renderer.render(scene, camera);
          frame = window.requestAnimationFrame(render);
        };
        const stop = () => {
          if (frame) window.cancelAnimationFrame(frame);
          frame = 0;
        };
        const start = () => {
          if (reducedMotion || document.hidden || frame || disposed) return;
          frame = window.requestAnimationFrame(render);
        };
        stopAnimation = stop;
        restartAnimation = start;

        if ("IntersectionObserver" in window) {
          intersectionObserver = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) start();
            else stop();
          }, { threshold: .01 });
          intersectionObserver.observe(container);
        } else start();

        container.dataset.ready = "true";
      } catch {
        // Keep the CSS/SVG fallback visible when WebGL or the Three.js chunk is unavailable.
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopAnimation();
      else restartAnimation();
    };
    document.addEventListener("visibilitychange", onVisibility);
    const startSetup = () => {
      if (setupStarted || disposed || container.closest("[hidden]")) return;
      setupStarted = true;
      void setup();
    };
    startSetup();
    const hiddenObserver = new MutationObserver(startSetup);
    hiddenObserver.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["hidden"] });

    return () => {
      disposed = true;
      stopAnimation();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      hiddenObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      disposeScene();
      renderer?.dispose();
      renderer?.forceContextLoss();
    };
  }, [variant]);

  return (
    <div ref={containerRef} className={`three-market-scene three-market-scene-${variant} ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} className="three-market-canvas" />
      <svg className="three-market-fallback" viewBox="0 0 720 270" preserveAspectRatio="xMidYMid meet">
        {Array.from({ length: 11 }, (_, index) => {
          const x = 30 + index * 65;
          const top = [148, 120, 137, 94, 116, 70, 89, 55, 74, 38, 56][index];
          const height = [34, 43, 56, 38, 50, 44, 61, 36, 45, 52, 32][index];
          const up = index % 3 !== 1;
          const color = up ? "#45E39A" : "#FF5268";
          return <g key={index} className={`three-fallback-candle ${up ? "is-up" : "is-down"}`}><path d={`M${x + 10} ${top - 27}V${top + height + 28}`} stroke={color} strokeWidth="2" /><rect x={x} y={top} width="20" height={height} rx="2" fill={color} fillOpacity=".52" /></g>;
        })}
      </svg>
    </div>
  );
}
