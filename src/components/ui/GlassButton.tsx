import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "gold" | "danger";
  size?: "sm" | "default" | "lg";
  loading?: boolean;
  as?: "button" | "a";
  href?: string;
}

export function GlassButton({
  children,
  variant = "primary",
  size = "default",
  loading = false,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const variantClass = {
    primary: "glass-btn-primary",
    secondary: "glass-btn-secondary",
    gold: "glass-btn-gold",
    danger:
      "bg-[rgba(220,104,104,0.2)] border border-[rgba(220,104,104,0.4)] text-[#f08080] hover:bg-[rgba(220,104,104,0.35)]",
  }[variant];

  const sizeClass = {
    sm: "px-3 py-1.5 text-sm rounded-xl",
    default: "px-5 py-2.5 text-sm rounded-2xl",
    lg: "px-7 py-3.5 text-base rounded-2xl",
  }[size];

  return (
    <button
      className={`glass-btn ${variantClass} ${sizeClass} ${loading ? "opacity-70 pointer-events-none" : ""} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <LoadingSpinner size={14} />
          {children}
        </span>
      ) : (
        children
      )}
    </button>
  );
}

function LoadingSpinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className="animate-spin"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="31.4"
        strokeDashoffset="10"
        opacity="0.3"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
