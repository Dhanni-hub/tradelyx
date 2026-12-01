"use client";

import React, { useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";

interface ExportChartButtonProps {
  svgData: string;
  filename: string;
}

/**
 * Exports the deterministic SVG signal illustration as a PNG file.
 */
export function ExportChartButton({ svgData, filename }: ExportChartButtonProps) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const svgBlob = new Blob([svgData], {
        type: "image/svg+xml;charset=utf-8",
      });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to render SVG"));
        img.src = url;
      });

      const canvas = document.createElement("canvas");
      canvas.width = 1600; // 2x retina export
      canvas.height = 1000;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${filename}.png`;
      link.href = pngUrl;
      link.click();
    } finally {
      setExporting(false);
    }
  }

  return (
    <GlassButton
      variant="secondary"
      size="sm"
      icon="download"
      onClick={handleExport}
      loading={exporting}
      aria-label={exporting ? "Exporting signal chart" : "Export signal chart as PNG"}
      title={exporting ? "Exporting chart…" : "Export chart as PNG"}
      className="!size-10 !p-0"
    >
      <span className="sr-only">Export PNG</span>
    </GlassButton>
  );
}
