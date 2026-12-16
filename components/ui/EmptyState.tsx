import React from "react";
import { Train, Search } from "lucide-react";
import { GlassCard } from "./GlassCard";

export interface EmptyStateProps {
  title?: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No Results Found",
  description,
  icon,
  action,
  className,
}) => {
  return (
    <GlassCard
      className={`flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto ${
        className || ""
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-[var(--bg-surface-elevated)] border border-[var(--border-glass)] flex items-center justify-center text-[var(--text-muted)] mb-4">
        {icon || <Search className="w-6 h-6 text-coral" />}
      </div>
      <h3 className="text-base font-bold text-[var(--text-primary)] mb-1">
        {title}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] mb-5 max-w-xs">
        {description}
      </p>
      {action && <div>{action}</div>}
    </GlassCard>
  );
};
