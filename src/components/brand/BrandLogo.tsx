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
              "conic-gradient(from 0deg, #78A69B, #D6B46A, #9BC5B7, #9A8068, #78A69B)",
            boxShadow: "0 0 12px rgba(120,166,155,0.45)",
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
