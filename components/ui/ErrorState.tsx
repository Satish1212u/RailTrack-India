import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { GlassButton } from "./GlassButton";
import { GlassCard } from "./GlassCard";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}) => {
  return (
    <GlassCard
      className={`flex flex-col items-center justify-center p-8 text-center max-w-lg mx-auto border-red-500/20 ${
        className || ""
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-coral/15 flex items-center justify-center text-coral mb-4 shadow-coral-glow/30">
        <AlertTriangle className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">
        {title}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] mb-6 max-w-sm">
        {message}
      </p>
      {onRetry && (
        <GlassButton variant="primary" size="md" onClick={onRetry}>
          <RefreshCw className="w-4 h-4 mr-1.5" />
          Retry Request
        </GlassButton>
      )}
    </GlassCard>
  );
};
