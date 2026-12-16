"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, ArrowRight, Clock, Filter } from "lucide-react";
import { StationBoardResult } from "@/types/railway";
import { GlassCard } from "../ui/GlassCard";
import { GlassTabs } from "../ui/GlassTabs";
import { GlassBadge } from "../ui/GlassBadge";
import { formatDelay } from "@/lib/utils";

export interface StationBoardViewProps {
  board: StationBoardResult;
  activeType: "all" | "arrivals" | "departures";
  onTypeChange: (type: "all" | "arrivals" | "departures") => void;
}

export const StationBoardView: React.FC<StationBoardViewProps> = ({
  board,
  activeType,
  onTypeChange,
}) => {
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ON_TIME" | "DELAYED" | "CANCELLED"
  >("ALL");

  const tabOptions = [
    { id: "all", label: "All Trains", count: board.trains.length },
    {
      id: "arrivals",
      label: "Arrivals",
      count: board.trains.filter((t) => t.type === "ARRIVAL").length,
    },
    {
      id: "departures",
      label: "Departures",
      count: board.trains.filter((t) => t.type === "DEPARTURE").length,
    },
  ];

  const filteredTrains = board.trains.filter((t) => {
    if (activeType === "arrivals" && t.type !== "ARRIVAL") return false;
    if (activeType === "departures" && t.type !== "DEPARTURE") return false;
    if (statusFilter === "ON_TIME" && t.status !== "ON_TIME") return false;
    if (statusFilter === "DELAYED" && t.status !== "DELAYED") return false;
    if (statusFilter === "CANCELLED" && t.status !== "CANCELLED") return false;
    return true;
  });

  return (
    <div className="w-full space-y-6">
      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-coral/15 flex items-center justify-center text-coral shadow-coral-glow border border-coral/30">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-extrabold text-2xl text-[var(--text-primary)]">
                  {board.station.name}
                </h2>
                <span className="text-sm font-bold text-coral px-2.5 py-0.5 rounded-lg bg-coral/10 border border-coral/25">
                  {board.station.code}
                </span>
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1">
                {board.station.state ? `${board.station.state} • ` : ""}Zone:{" "}
                {board.station.zone || "IR"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <GlassBadge variant="live" pulse={board.freshness === "LIVE"}>
              {board.freshness === "FIXTURE"
                ? "Demo station board"
                : board.freshness === "LIVE"
                ? "Live station board"
                : "Station board"}
            </GlassBadge>
          </div>
        </div>
      </GlassCard>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <GlassTabs
          tabs={tabOptions}
          activeTab={activeType}
          onChange={(id) => onTypeChange(id as "all" | "arrivals" | "departures")}
        />

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-[var(--text-muted)] mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {(["ALL", "ON_TIME", "DELAYED", "CANCELLED"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === filter
                  ? "bg-navy text-ivory dark:bg-coral dark:text-white"
                  : "glass-panel text-[var(--text-secondary)] hover:text-coral"
              }`}
            >
              {filter === "ALL" ? "All" : filter.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {filteredTrains.length === 0 ? (
        <GlassCard className="p-8 text-center text-[var(--text-secondary)]">
          <Clock className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="font-bold text-base text-[var(--text-primary)]">
            No trains matching this criteria
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Try switching the filter or checking other arrival/departure windows.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredTrains.map((item, idx) => {
            const delay = formatDelay(item.delayMinutes);
            const isArrival = item.type === "ARRIVAL";

            return (
              <GlassCard
                key={`${item.trainNumber}-${item.type}-${idx}`}
                variant="interactive"
                className="p-4 md:p-5 border border-[var(--border-glass)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isArrival
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-coral/15 text-coral border border-coral/20"
                      }`}
                    >
                      {isArrival ? "ARR" : "DEP"}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/train-status?train=${item.trainNumber}`}
                          className="font-extrabold text-base text-[var(--text-primary)] hover:text-coral transition-colors"
                        >
                          {item.trainNumber} — {item.trainName}
                        </Link>
                      </div>
                      <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5">
                        <span>{item.origin.code}</span>
                        <ArrowRight className="w-3 h-3 text-coral" />
                        <span>{item.destination.code}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-[var(--border-glass)]">
                    {item.platform && (
                      <div className="text-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                          Platform
                        </span>
                        <span className="text-sm font-extrabold text-coral block">
                          PF {item.platform}
                        </span>
                      </div>
                    )}

                    <div className="text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                        {isArrival ? "Arrival" : "Departure"}
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-sm font-extrabold text-[var(--text-primary)]">
                          {item.expectedTime}
                        </span>
                        {item.expectedTime !== item.scheduledTime && (
                          <span className="text-[11px] line-through text-[var(--text-muted)]">
                            {item.scheduledTime}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right min-w-[90px]">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full border inline-block ${
                          typeof item.delayMinutes === "number" && item.delayMinutes > 0
                            ? "bg-coral/15 text-coral border-coral/30"
                            : typeof item.delayMinutes === "number"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : "bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-glass)]"
                        }`}
                      >
                        {delay.text}
                      </span>
                    </div>

                    <Link
                      href={`/train-status?train=${item.trainNumber}`}
                      className="p-2 rounded-xl glass-panel text-[var(--text-muted)] hover:text-coral transition-colors"
                      aria-label="Track train"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
