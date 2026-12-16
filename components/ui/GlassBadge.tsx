import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "on-time"
  | "delayed"
  | "cancelled"
  | "running"
  | "completed"
  | "neutral"
  | "coral"
  | "live";

export interface GlassBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  pulse?: boolean;
}

export const GlassBadge: React.FC<GlassBadgeProps> = ({
  className,
  variant = "neutral",
  pulse = false,
  children,
  ...props
}) => {
  const variantStyles: Record<BadgeVariant, string> = {
    "on-time":
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    delayed:
      "bg-coral/15 text-coral border-coral/35 shadow-coral-glow/30",
    cancelled:
      "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30",
    running:
      "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
    completed:
      "bg-slate-500/15 text-slate-700 dark:text-slate-400 border-slate-500/25",
    neutral:
      "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-glass)]",
    coral:
      "bg-coral text-white border-coral shadow-coral-glow",
    live:
      "bg-coral/20 text-coral border-coral/40 font-bold",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border backdrop-blur-md select-none",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-coral opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-coral"></span>
        </span>
      )}
      {children}
    </span>
  );
};
