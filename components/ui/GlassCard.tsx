import React from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "coral" | "interactive";
  glow?: boolean;
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, variant = "default", glow = false, children, ...props }, ref) => {
    const variantClass = {
      default: "glass-panel",
      elevated: "glass-panel-elevated",
      coral: "glass-panel-coral",
      interactive:
        "glass-panel hover:border-coral/40 hover:shadow-coral-glow transition-all duration-300 cursor-pointer",
    }[variant];

    return (
      <div
        ref={ref}
        className={cn(
          "rounded-2xl p-5 relative overflow-hidden backdrop-blur-md",
          variantClass,
          glow && "coral-glow",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

GlassCard.displayName = "GlassCard";
