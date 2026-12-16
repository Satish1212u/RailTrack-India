import React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export interface GlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  onClear?: () => void;
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  ({ className, label, error, icon, onClear, value, ...props }, ref) => {
    const id = React.useId();
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={props.id || id} className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3.5 text-[var(--text-muted)] pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref} id={id}
            value={value}
            className={cn(
              "w-full rounded-xl px-4 py-3 text-sm transition-all duration-200",
              "glass-panel text-[var(--text-primary)] placeholder-[var(--text-muted)]",
              "focus:outline-none focus:ring-2 focus:ring-coral/50 focus:border-coral/60 focus:shadow-coral-glow",
              icon && "pl-11",
              onClear && value && "pr-10",
              error && "border-red-500/80 focus:ring-red-500/50",
              className
            )}
            {...props}
          />
          {onClear && value && (
            <button
              type="button"
              onClick={onClear}
              className="absolute right-3.5 p-1 rounded-md text-[var(--text-muted)] hover:text-coral hover:bg-coral/10 transition-colors"
              aria-label="Clear input"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {error && <span className="text-xs font-medium text-red-500">{error}</span>}
      </div>
    );
  }
);

GlassInput.displayName = "GlassInput";
