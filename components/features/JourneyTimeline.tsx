"use client";

import React from "react";
import { Check, Radio } from "lucide-react";
import { RouteStop } from "@/types/railway";
import { formatDelay } from "@/lib/utils";

export interface JourneyTimelineProps {
  stops: RouteStop[];
  currentStopCode?: string;
  previousStopCode?: string;
  nextStopCode?: string;
  boardingCode?: string;
  destinationCode?: string;
}

export const JourneyTimeline: React.FC<JourneyTimelineProps> = ({
  stops,
  currentStopCode,
  previousStopCode,
  nextStopCode,
  boardingCode,
  destinationCode,
}) => {
  const exactIdx = currentStopCode
    ? stops.findIndex((s) => s.station.code === currentStopCode)
    : -1;
  const fallbackPrevIdx =
    exactIdx === -1 && previousStopCode
      ? stops.findIndex((s) => s.station.code === previousStopCode)
      : -1;
  const currentIdx =
    exactIdx !== -1
      ? exactIdx
      : fallbackPrevIdx !== -1
      ? fallbackPrevIdx
      : stops.findIndex((s) => s.status === "CURRENT");

  return (
    <div className="w-full py-4">
      {exactIdx === -1 && currentStopCode && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-coral/10 border border-coral/25 text-xs font-bold text-coral flex items-center gap-2">
          <Radio className="w-4 h-4 animate-pulse shrink-0" />
          <span>
            Train is currently in transit passing {currentStopCode}
            {previousStopCode && nextStopCode
              ? ` (between ${previousStopCode} and ${nextStopCode})`
              : ""}
          </span>
        </div>
      )}
      <div className="relative border-l-2 border-[var(--border-glass)] ml-4 md:ml-6 space-y-5">
        {stops.map((stop, index) => {
          const isCurrent =
            stop.status === "CURRENT" ||
            (exactIdx !== -1 && index === exactIdx) ||
            (exactIdx === -1 && fallbackPrevIdx !== -1 && index === fallbackPrevIdx);
          const isCompleted =
            stop.status === "COMPLETED" || (currentIdx > 0 && index < currentIdx);
          const isBoarding = Boolean(boardingCode) && stop.station.code === boardingCode;
          const isSelectedDest =
            Boolean(destinationCode) && stop.station.code === destinationCode;
          const delay = formatDelay(stop.delayMinutes);

          const arrDisplay = stop.actualArrival || stop.expectedArrival || stop.scheduledArrival;
          const depDisplay =
            stop.actualDeparture || stop.expectedDeparture || stop.scheduledDeparture;

          return (
            <div key={`${stop.station.code}-${index}`} className="relative pl-6 md:pl-8 group">
              {/* Timeline Node Indicator */}
              <div
                className={`absolute -left-[17px] top-1.5 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isCurrent
                    ? "bg-coral text-white ring-4 ring-coral/30 shadow-coral-glow scale-110"
                    : isCompleted
                    ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40"
                    : "bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] border border-[var(--border-glass)]"
                }`}
              >
                {isCurrent ? (
                  <Radio className="w-4 h-4 animate-pulse" />
                ) : isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <span className="text-[11px] font-bold">{stop.stopNumber}</span>
                )}
              </div>

              {/* Station Card */}
              <div
                className={`rounded-2xl p-4 md:p-5 transition-all duration-200 border ${
                  isCurrent
                    ? "glass-panel-coral border-coral shadow-coral-glow/30"
                    : isBoarding || isSelectedDest
                    ? "glass-panel border-coral/50"
                    : isCompleted
                    ? "glass-panel opacity-85 hover:opacity-100"
                    : "glass-panel"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-base md:text-lg text-[var(--text-primary)]">
                        {stop.station.name}
                      </span>
                      <span className="text-xs font-bold text-coral px-2 py-0.5 rounded-md bg-coral/10 border border-coral/20">
                        {stop.station.code}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-extrabold text-white px-2 py-0.5 rounded-full bg-coral">
                          LAST REPORTED
                        </span>
                      )}
                      {isBoarding && (
                        <span className="text-[10px] font-extrabold text-navy dark:text-white px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-500/40">
                          BOARDING
                        </span>
                      )}
                      {isSelectedDest && (
                        <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40">
                          YOUR DESTINATION
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 mt-1 flex-wrap">
                      <span>Stop #{stop.stopNumber}</span>
                      <span>•</span>
                      <span>Day {stop.dayCount}</span>
                      <span>•</span>
                      <span>{stop.distanceKm} km</span>
                      {stop.platform && (
                        <>
                          <span>•</span>
                          <span className="font-bold text-coral">PF {stop.platform}</span>
                        </>
                      )}
                      {typeof stop.haltMinutes === "number" && stop.haltMinutes > 0 && (
                        <>
                          <span>•</span>
                          <span className="px-1.5 py-0.2 rounded bg-[var(--border-glass)] text-[var(--text-secondary)] font-semibold text-[11px]">
                            Halt: {stop.haltMinutes} min
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Delay Pill */}
                  <div className="self-start sm:self-auto">
                    {stop.delayMinutes !== null && stop.delayMinutes !== undefined ? (
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                          stop.delayMinutes > 0
                            ? "bg-coral/15 text-coral border-coral/30"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                        }`}
                      >
                        {delay.text}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-[var(--border-glass)] text-[var(--text-muted)]">
                        Scheduled
                      </span>
                    )}
                  </div>
                </div>

                {/* Arrival & Departure Comparison */}
                <div className="grid grid-cols-2 gap-4 mt-4 pt-3 border-t border-[var(--border-glass)] text-xs">
                  <div>
                    <span className="font-semibold text-[var(--text-muted)] block uppercase tracking-wider text-[10px]">
                      {stop.actualArrival
                        ? "Actual Arrival"
                        : stop.expectedArrival
                        ? "Expected Arrival"
                        : "Scheduled Arrival"}
                    </span>
                    <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                      {stop.scheduledArrival === "START" ? (
                        <span className="font-bold text-[var(--text-primary)]">Origin</span>
                      ) : (
                        <>
                          <span className="font-bold text-sm text-[var(--text-primary)]">
                            {arrDisplay}
                          </span>
                          {arrDisplay !== stop.scheduledArrival && (
                            <span className="text-[11px] line-through text-[var(--text-muted)]">
                              Sch: {stop.scheduledArrival}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="font-semibold text-[var(--text-muted)] block uppercase tracking-wider text-[10px]">
                      {stop.actualDeparture
                        ? "Actual Departure"
                        : stop.expectedDeparture
                        ? "Expected Departure"
                        : "Scheduled Departure"}
                    </span>
                    <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                      {stop.scheduledDeparture === "END" ? (
                        <span className="font-bold text-[var(--text-primary)]">Terminating</span>
                      ) : (
                        <>
                          <span className="font-bold text-sm text-[var(--text-primary)]">
                            {depDisplay}
                          </span>
                          {depDisplay !== stop.scheduledDeparture && (
                            <span className="text-[11px] line-through text-[var(--text-muted)]">
                              Sch: {stop.scheduledDeparture}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
