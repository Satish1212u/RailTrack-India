import React from "react";
import { Gauge } from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { TrainStatusResult } from "@/types/railway";
import { formatDelay } from "@/lib/utils";

export interface JourneyProgressCardProps {
  status: TrainStatusResult;
}

export const JourneyProgressCard: React.FC<JourneyProgressCardProps> = ({
  status,
}) => {
  const delay = formatDelay(status.delayMinutes);
  const percent = Math.min(Math.max(status.progressPercentage || 0, 0), 100);

  const remainingDistance =
    typeof status.totalDistanceKm === "number" &&
    typeof status.distanceCoveredKm === "number"
      ? Math.max(0, status.totalDistanceKm - status.distanceCoveredKm)
      : null;

  return (
    <GlassCard variant="default" className="p-5 md:p-6 border border-[var(--border-glass)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Gauge className="w-5 h-5 text-coral" />
          <h3 className="font-bold text-base text-[var(--text-primary)]">
            Journey Progress
          </h3>
        </div>
        <span className="text-xs font-bold text-coral px-2.5 py-1 rounded-full bg-coral/10 border border-coral/25">
          {percent}% Complete
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[var(--border-glass)] h-3 rounded-full overflow-hidden p-0.5">
        <div
          className="bg-coral h-full rounded-full transition-all duration-700 shadow-coral-glow"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[var(--border-glass)]">
        <div>
          <span className="text-[11px] font-semibold text-[var(--text-muted)] block uppercase tracking-wider">
            Stations Done
          </span>
          <span className="text-sm font-bold text-[var(--text-primary)] mt-0.5 block">
            {status.totalStopsCount > 0
              ? `${status.completedStopsCount} of ${status.totalStopsCount}`
              : "N/A"}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-[var(--text-muted)] block uppercase tracking-wider">
            Distance Covered
          </span>
          <span className="text-sm font-bold text-[var(--text-primary)] mt-0.5 block">
            {typeof status.distanceCoveredKm === "number"
              ? `${status.distanceCoveredKm} km`
              : "N/A"}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-[var(--text-muted)] block uppercase tracking-wider">
            Distance Left
          </span>
          <span className="text-sm font-bold text-[var(--text-primary)] mt-0.5 block">
            {remainingDistance !== null ? `${remainingDistance} km` : "N/A"}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-[var(--text-muted)] block uppercase tracking-wider">
            Current Delay
          </span>
          <span className={`text-sm font-bold mt-0.5 block ${delay.colorClass}`}>
            {["NOT_STARTED", "CANCELLED"].includes(status.runningState) ? "—" : delay.text}
          </span>
        </div>
      </div>
    </GlassCard>
  );
};
