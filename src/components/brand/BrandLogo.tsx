import React from "react";
import Link from "next/link";

export function BrandLogo({
  size = "default",
  className = "",
}: {
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const textSizes = {
    sm: "text-lg",
    default: "text-xl",
    lg: "text-3xl",
  };

  const dotSizes = {
    sm: "w-1.5 h-1.5",
    default: "w-2 h-2",
    lg: "w-3 h-3",
  };

  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 font-bold tracking-tight ${textSizes[size]} ${className}`}
    >
      {/* Orb mark */}
      <span className="relative flex items-center justify-center">
        <span
          className={`${dotSizes[size]} rounded-full`}
          style={{
            background:
              "conic-gradient(from 0deg, #4A9EFF, #7B6EF6, #22D3EE, #4A9EFF)",
            boxShadow: "0 0 12px rgba(74,158,255,0.6)",
          }}
        />
      </span>
      {/* Wordmark */}
      <span className="text-gradient-blue-violet">TRADE</span>
      <span
        style={{ color: "#D6B46A", marginLeft: "-0.35em" }}
      >
        lyx
      </span>
    </Link>
  );
}
