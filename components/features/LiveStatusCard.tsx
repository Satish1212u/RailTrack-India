"use client";

import React from "react";
import Link from "next/link";
import {
  Train,
  MapPin,
  Calendar,
  Bookmark,
  Navigation,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Radio,
  RefreshCw,
  Share2,
  AlertTriangle,
} from "lucide-react";
import { TrainStatusResult } from "@/types/railway";
import { GlassCard } from "../ui/GlassCard";
import { GlassBadge } from "../ui/GlassBadge";
import { formatDelay, formatRelativeTime } from "@/lib/utils";
import { useFavourites } from "@/lib/hooks/useFavourites";

export interface LiveStatusCardProps {
  status: TrainStatusResult;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  autoRefreshActive?: boolean;
  onToggleAutoRefresh?: () => void;
}

export const LiveStatusCard: React.FC<LiveStatusCardProps> = ({
  status,
  onRefresh,
  isRefreshing = false,
  autoRefreshActive,
  onToggleAutoRefresh,
}) => {
  const { isFavourite, toggleFavourite } = useFavourites();
  const [share, setShare] = React.useState("");
  const delayInfo = formatDelay(status.delayMinutes);
  const favorited = isFavourite(status.trainNumber);

  const getRunningBadgeVariant = () => {
    switch (status.runningState) {
      case "ON_TIME":
        return "on-time";
      case "DELAYED":
        return "delayed";
      case "CANCELLED":
        return "cancelled";
      case "COMPLETED":
        return "completed";
      default:
        return "running";
    }
  };

  const isStale =
    status.freshness === "CACHED" ||
    (typeof status.observationAgeMinutes === "number" && status.observationAgeMinutes > 10);

  return (
    <GlassCard variant="elevated" className="p-5 md:p-8 border border-[var(--border-glass)]">
      {status.freshness !== "LIVE" && (
        <div
          role="status"
          className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {status.freshness === "FIXTURE"
              ? "Demo journey · Simulated status (not real-time)"
              : isStale && typeof status.observationAgeMinutes === "number"
              ? `Cached observation (${status.observationAgeMinutes}m old) · May not reflect current position`
              : "Last known report · May be outdated"}
          </span>
        </div>
      )}

      {/* Top Bar: Train Name, Number, Running State & Favourites */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-glass)]">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-coral/15 flex items-center justify-center text-coral shadow-coral-glow border border-coral/30 shrink-0">
            <Train className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-xl md:text-2xl text-[var(--text-primary)]">
                {status.trainNumber}
              </span>
              <span className="font-bold text-base md:text-xl text-[var(--text-primary)]">
                {status.trainName}
              </span>
            </div>
            <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-2 mt-1">
              <Calendar className="w-3.5 h-3.5 text-coral" />
              <span>Origin Date: {status.journeyDate}</span>
              {status.boardingDate && status.boardingDate !== status.journeyDate && (
                <>
                  <span>•</span>
                  <span>Boarding Date: {status.boardingDate}</span>
                </>
              )}
              <span>•</span>
              <span className="flex items-center gap-1">
                <Radio className="w-3 h-3 text-coral" />
                {status.freshness === "FIXTURE"
                  ? "Sample"
                  : status.lastUpdated
                  ? `Updated ${formatRelativeTime(status.lastUpdated)}`
                  : "Update time unknown"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <GlassBadge
            variant={getRunningBadgeVariant()}
            pulse={status.runningState === "RUNNING" && status.freshness === "LIVE"}
          >
            {status.runningState.replace("_", " ")}
          </GlassBadge>

          <button
            type="button"
            onClick={() =>
              toggleFavourite({
                trainNumber: status.trainNumber,
                trainName: status.trainName,
                sourceCode: status.source.code,
                sourceName: status.source.name,
                destinationCode: status.destination.code,
                destinationName: status.destination.name,
              })
            }
            className={`p-2 rounded-xl glass-panel transition-colors cursor-pointer ${
              favorited
                ? "text-coral border-coral/40 bg-coral/10"
                : "text-[var(--text-muted)] hover:text-coral"
            }`}
            aria-pressed={favorited}
            aria-label={favorited ? "Remove from favourites" : "Add to favourites"}
          >
            <Bookmark className={`w-5 h-5 ${favorited ? "fill-coral" : ""}`} />
          </button>
        </div>
      </div>

      {/* Origin -> Destination Route Banner */}
      <div className="py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-5 flex flex-col">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Origin Station
          </span>
          <span className="font-extrabold text-xl text-[var(--text-primary)] mt-0.5">
            {status.source.name}
          </span>
          <span className="text-sm font-semibold text-coral">({status.source.code})</span>
        </div>

        <div className="md:col-span-2 flex flex-col items-center justify-center text-center px-3 py-3 rounded-2xl bg-coral/10 border border-coral/20">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Delay Status
          </span>
          <span className={`text-base font-extrabold mt-0.5 ${delayInfo.colorClass}`}>
            {status.runningState === "NOT_STARTED"
              ? "Awaiting departure"
              : status.runningState === "CANCELLED"
              ? "Cancelled"
              : delayInfo.text}
          </span>
          {typeof status.distanceCoveredKm === "number" && (
            <span className="text-[10px] text-[var(--text-muted)] mt-1">
              {status.distanceCoveredKm} km covered
            </span>
          )}
        </div>

        <div className="md:col-span-5 flex flex-col md:items-end">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Destination Station
          </span>
          <span className="font-extrabold text-xl text-[var(--text-primary)] mt-0.5">
            {status.destination.name}
          </span>
          <span className="text-sm font-semibold text-coral">
            ({status.destination.code})
          </span>
        </div>
      </div>

      {/* Station Indicators: Last Reported Station & Next Station */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-glass)]">
        {/* Last Reported Station */}
        <div className="p-4 rounded-xl glass-panel border border-coral/20 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-coral/20 flex items-center justify-center text-coral shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-coral">
              {status.isEstimatedLocation ? "Last Reported / Estimated" : "Last Reported Station"}
            </div>
            <div className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              {status.lastReportedStation
                ? `${status.lastReportedStation.name} (${status.lastReportedStation.code})`
                : status.currentStation
                ? `${status.currentStation.name} (${status.currentStation.code})`
                : status.runningState === "NOT_STARTED"
                ? "Awaiting departure"
                : "Station report pending"}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-1 flex flex-wrap items-center gap-2">
              <span>
                {status.lastReportedStation?.status ||
                  (status.currentStation?.isDeparted ? "Departed" : "Reported")}
              </span>
              {status.lastReportedStation?.reportedAt && (
                <span>• At {status.lastReportedStation.reportedAt} IST</span>
              )}
              {status.currentStation?.platform && (
                <span className="font-bold text-coral">
                  • PF {status.currentStation.platform}
                </span>
              )}
            </div>
            {status.previousStation && (
              <div className="text-[11px] text-[var(--text-muted)] mt-1">
                Previous: {status.previousStation.name} ({status.previousStation.code})
              </div>
            )}
          </div>
        </div>

        {/* Next Station */}
        <div className="p-4 rounded-xl glass-panel flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-elevated)] flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <Navigation className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Next Scheduled Halt
            </div>
            <div className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              {status.nextStation
                ? `${status.nextStation.name} (${status.nextStation.code})`
                : status.runningState === "COMPLETED"
                ? "Destination reached"
                : "No next station reported"}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-1 flex flex-wrap items-center gap-2">
              {status.nextStation && (
                <>
                  {status.nextStation.expectedArrival !== "--:--" && (
                    <span>
                      Expected{" "}
                      <strong className="text-coral">
                        {status.nextStation.expectedArrival} IST
                      </strong>
                    </span>
                  )}
                  {status.nextStation.scheduledArrival !== "--:--" && (
                    <span>Scheduled {status.nextStation.scheduledArrival} IST</span>
                  )}
                  {status.nextStation.platform && (
                    <span className="font-bold text-coral">
                      • PF {status.nextStation.platform}
                    </span>
                  )}
                  {typeof status.nextStation.distanceRemainingKm === "number" && (
                    <span>• {status.nextStation.distanceRemainingKm} km away</span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Disruption / Cancellation / Reschedule Notices */}
      {status.cancellationNotice && (
        <div className="mt-4 p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Cancellation Notice: {status.cancellationNotice}</span>
        </div>
      )}

      {status.diversionNotice && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Diversion Notice: {status.diversionNotice}</span>
        </div>
      )}

      {status.rescheduledNotice && (
        <div className="mt-4 p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Rescheduled Notice: {status.rescheduledNotice}</span>
        </div>
      )}

      {/* Bottom Transparency Metadata Banner */}
      <div className="mt-6 pt-4 border-t border-[var(--border-glass)] flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-[var(--text-muted)] gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>
            Data Source:{" "}
            <strong className="text-[var(--text-secondary)]">{status.dataSource}</strong>{" "}
            ({status.freshness})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {typeof autoRefreshActive === "boolean" && onToggleAutoRefresh && (
            <button
              type="button"
              onClick={onToggleAutoRefresh}
              className="px-2.5 py-1 rounded-lg glass-panel font-semibold text-[11px] hover:text-coral cursor-pointer"
            >
              Auto-refresh: {autoRefreshActive ? "ON (45s)" : "PAUSED"}
            </button>
          )}
          {onRefresh && (
            <button
              className="font-bold text-coral hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
          <button
            type="button"
            className="font-bold hover:text-coral inline-flex items-center gap-1 cursor-pointer"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setShare("Link copied");
              } catch {
                setShare("Copy URL from address bar");
              }
              setTimeout(() => setShare(""), 3000);
            }}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{share || "Share link"}</span>
          </button>
          <Link
            prefetch={false}
            href={`/train/${status.trainNumber}`}
            className="text-coral hover:underline font-bold inline-flex items-center gap-1"
          >
            <span>Timetable</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </GlassCard>
  );
};
