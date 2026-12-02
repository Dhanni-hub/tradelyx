import React from "react";
import Link from "next/link";

export function BrandLogo({
  size = "default",
  className = "",
  href = "/",
}: {
  size?: "sm" | "default" | "lg";
  className?: string;
  href?: string;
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
      href={href}
      className={`inline-flex items-center gap-2 font-bold tracking-tight ${textSizes[size]} ${className}`}
    >
      <span aria-hidden="true" className={`${dotSizes[size]} shrink-0 rounded-full bg-[#F4F6FA]/80`} />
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
