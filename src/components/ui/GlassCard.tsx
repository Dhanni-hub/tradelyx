import React from "react";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  level?: 1 | 2 | 3;
  hover?: boolean;
  onClick?: () => void;
  as?: React.ElementType;
}

export function GlassCard({
  children,
  className = "",
  level = 1,
  hover = false,
  onClick,
  as: Tag = "div",
}: GlassCardProps) {
  const layerClass = {
    1: "glass-l1",
    2: "glass-l2",
    3: "glass-l3",
  }[level];

  return (
    <Tag
      className={`${layerClass} rounded-2xl ${hover ? "signal-card cursor-pointer" : ""} ${className}`}
      onClick={onClick}
    >
      {children}
    </Tag>
  );
}

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
}

export function GlassPanel({
  children,
  className = "",
  title,
  action,
}: GlassPanelProps) {
  return (
    <div className={`glass-l2 rounded-2xl p-6 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-5">
          {title && (
            <h2 className="text-base font-semibold text-[#F4F6FA]">{title}</h2>
          )}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function GlassDivider({ className = "" }: { className?: string }) {
  return <hr className={`divider-glass my-4 ${className}`} />;
}
