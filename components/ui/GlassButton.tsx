import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "coral-outline";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const GlassButton = React.forwardRef<
  HTMLButtonElement,
  GlassButtonProps
>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const sizeClasses = {
      sm: "px-3.5 py-1.5 text-xs rounded-xl gap-1.5 font-medium",
      md: "px-5 py-2.5 text-sm rounded-xl gap-2 font-semibold",
      lg: "px-7 py-3.5 text-base rounded-2xl gap-2.5 font-bold",
    }[size];

    const variantClasses = {
      primary:
        "bg-coral text-white shadow-coral-glow hover:bg-coral-600 hover:shadow-coral-glow-lg active:scale-[0.98] transition-all duration-200 border border-coral/20",
      secondary:
        "glass-panel text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] hover:border-coral/30 active:scale-[0.98] transition-all duration-200",
      ghost:
        "text-[var(--text-primary)] hover:bg-coral/10 hover:text-coral active:scale-[0.98] transition-all duration-200",
      outline:
        "border border-[var(--border-glass)] text-[var(--text-primary)] hover:border-coral/50 hover:text-coral active:scale-[0.98] transition-all duration-200",
      "coral-outline":
        "border border-coral/50 text-coral hover:bg-coral/10 active:scale-[0.98] transition-all duration-200",
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/60 focus-visible:ring-offset-2",
          sizeClasses,
          variantClasses,
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin text-current" />}
        {children}
      </button>
    );
  }
);

GlassButton.displayName = "GlassButton";
