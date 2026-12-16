import React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "card" | "line" | "circle" | "timeline";
}

export const LoadingSkeleton: React.FC<SkeletonProps> = ({
  className,
  variant = "line",
  ...props
}) => {
  if (variant === "card") {
    return (
      <div
        className={cn(
          "glass-panel rounded-2xl p-6 animate-pulse space-y-4",
          className
        )}
        {...props}
      >
        <div className="flex items-center justify-between">
          <div className="h-6 w-1/3 bg-[var(--text-muted)]/15 rounded-lg"></div>
          <div className="h-5 w-20 bg-coral/20 rounded-full"></div>
        </div>
        <div className="h-10 w-2/3 bg-[var(--text-muted)]/15 rounded-xl"></div>
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="h-16 bg-[var(--text-muted)]/10 rounded-xl"></div>
          <div className="h-16 bg-[var(--text-muted)]/10 rounded-xl"></div>
          <div className="h-16 bg-[var(--text-muted)]/10 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (variant === "timeline") {
    return (
      <div className="space-y-4 animate-pulse p-4" {...props}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-4 items-center">
            <div className="w-4 h-4 rounded-full bg-coral/25"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/4 bg-[var(--text-muted)]/20 rounded"></div>
              <div className="h-3 w-1/2 bg-[var(--text-muted)]/10 rounded"></div>
            </div>
            <div className="h-4 w-16 bg-[var(--text-muted)]/20 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "circle") {
    return (
      <div
        className={cn(
          "rounded-full bg-[var(--text-muted)]/20 animate-pulse",
          className
        )}
        {...props}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg bg-[var(--text-muted)]/15 animate-pulse h-4 w-full",
        className
      )}
      {...props}
    />
  );
};
