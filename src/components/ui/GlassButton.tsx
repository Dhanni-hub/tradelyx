import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "gold" | "danger";
  size?: "sm" | "default" | "lg";
  loading?: boolean;
  as?: "button" | "a";
  href?: string;
  icon?: "arrow" | "check" | "save" | "plus" | "send" | "download" | "trash" | "shield" | "refresh" | "search" | "logout" | "spark" | "copy";
}

const iconPaths = {
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  check: <><path d="m5 12 4 4L19 6" /></>,
  save: <><path d="M5 3h12l3 3v15H4V3zM8 3v6h8V3M8 21v-8h8v8" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" /></>,
  shield: <><path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/></>,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 11.8-2L20 12M4 12l2.7 5a7 7 0 0 0 11.8-2"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1L19 16Z"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/></>,
};

export function GlassButton({
  children,
  variant = "primary",
  size = "default",
  loading = false,
  icon,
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
        <span className="inline-flex items-center justify-center gap-2">
          {icon && <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">{iconPaths[icon]}</svg>}
          {children}
        </span>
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
