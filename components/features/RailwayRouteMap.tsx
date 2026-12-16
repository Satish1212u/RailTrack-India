"use client";

import React, { useState } from "react";
import { MapPin, Navigation, Radio } from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { RouteStop } from "@/types/railway";

export interface RailwayRouteMapProps {
  stops: RouteStop[];
  currentStopCode?: string;
  isEstimatedLocation?: boolean;
}

export const RailwayRouteMap: React.FC<RailwayRouteMapProps> = ({
  stops,
  currentStopCode,
  isEstimatedLocation = false,
}) => {
  const [selectedStation, setSelectedStation] = useState<RouteStop | null>(null);

  const validStops = stops
    .map((stop) => ({
      ...stop,
      coords: stop.station.coordinates || null,
    }))
    .filter((s) => s.coords !== null);

  if (validStops.length < 2) {
    return (
      <GlassCard className="p-8 text-center text-sm text-[var(--text-secondary)]">
        <MapPin className="w-8 h-8 text-coral mx-auto mb-2" />
        <p>Geographical coordinates are unavailable for this route.</p>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Detailed station progression is available on the Journey Timeline.
        </p>
      </GlassCard>
    );
  }

  const lats = validStops.map((s) => s.coords!.latitude);
  const lons = validStops.map((s) => s.coords!.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  const latSpan = Math.max(maxLat - minLat, 0.5);
  const lonSpan = Math.max(maxLon - minLon, 0.5);

  const width = 800;
  const height = 450;
  const padding = 60;

  const project = (lat: number, lon: number) => {
    const x = padding + ((lon - minLon) / lonSpan) * (width - 2 * padding);
    const y =
      height - padding - ((lat - minLat) / latSpan) * (height - 2 * padding);
    return { x, y };
  };

  const points = validStops.map((s) => ({
    ...s,
    ...project(s.coords!.latitude, s.coords!.longitude),
  }));

  const currentIdx = currentStopCode
    ? points.findIndex((p) => p.station.code === currentStopCode)
    : points.findIndex((p) => p.status === "CURRENT");

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <GlassCard
      variant="elevated"
      className="p-5 md:p-6 border border-[var(--border-glass)] overflow-hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-coral" />
            <h3 className="font-extrabold text-base md:text-lg text-[var(--text-primary)]">
              Interactive Route Map
            </h3>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Station-to-station corridor plotted using verified station coordinates
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-coral/15 text-coral border border-coral/30">
            <Radio className="w-3 h-3 text-coral" />
            {currentStopCode
              ? isEstimatedLocation
                ? "Estimated Position"
                : "Last Reported Station"
              : "Scheduled Route"}
          </span>
        </div>
      </div>

      <div className="w-full relative rounded-2xl bg-navy/95 border border-[var(--border-glass)] overflow-hidden aspect-[16/9] max-h-[460px]">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full select-none">
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          <line x1="0" y1="150" x2={width} y2="150" stroke="rgba(244,237,224,0.06)" strokeDasharray="4 4" />
          <line x1="0" y1="300" x2={width} y2="300" stroke="rgba(244,237,224,0.06)" strokeDasharray="4 4" />
          <line x1="260" y1="0" x2="260" y2={height} stroke="rgba(244,237,224,0.06)" strokeDasharray="4 4" />
          <line x1="530" y1="0" x2="530" y2={height} stroke="rgba(244,237,224,0.06)" strokeDasharray="4 4" />

          <polyline
            fill="none"
            stroke="#FF6B58"
            strokeWidth="8"
            strokeOpacity="0.22"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
          <polyline
            fill="none"
            stroke="#FF6B58"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />

          {points.map((p, idx) => {
            const isStationCurrent =
              p.status === "CURRENT" ||
              (Boolean(currentStopCode) && p.station.code === currentStopCode);
            const isCompleted =
              p.status === "COMPLETED" || (currentIdx > 0 && idx < currentIdx);

            // Show label for endpoints, current station, and spaced intermediate stops to prevent overlap
            const showLabel =
              idx === 0 ||
              idx === points.length - 1 ||
              isStationCurrent ||
              points.length <= 16 ||
              idx % Math.ceil(points.length / 12) === 0;

            return (
              <g
                key={`${p.station.code}-${idx}`}
                onClick={() => setSelectedStation(p)}
                className="cursor-pointer group"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isStationCurrent ? "8" : "5"}
                  fill={isStationCurrent ? "#FF6B58" : isCompleted ? "#10B981" : "#F4EDE0"}
                  stroke="#14213D"
                  strokeWidth="2"
                  filter={isStationCurrent ? "url(#glow)" : undefined}
                />

                {isStationCurrent && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="14"
                    fill="none"
                    stroke="#FF6B58"
                    strokeWidth="2"
                    className="animate-ping opacity-60"
                  />
                )}

                {showLabel && (
                  <text
                    x={p.x}
                    y={p.y - 12}
                    textAnchor="middle"
                    fill="#F4EDE0"
                    fontSize="11"
                    fontWeight="bold"
                    className="pointer-events-none"
                  >
                    {p.station.code}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {selectedStation && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs p-3 rounded-xl glass-panel-elevated border border-coral/40 text-xs shadow-lg flex items-start justify-between gap-3">
            <div>
              <div className="font-extrabold text-sm text-[var(--text-primary)]">
                {selectedStation.station.name} ({selectedStation.station.code})
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Stop #{selectedStation.stopNumber} • Day {selectedStation.dayCount} •{" "}
                {selectedStation.distanceKm} km
              </div>
              <div className="text-[11px] text-coral font-semibold mt-1">
                Sch Arr: {selectedStation.scheduledArrival} • Sch Dep:{" "}
                {selectedStation.scheduledDeparture}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStation(null)}
              aria-label="Close station tooltip"
              className="p-1 text-[var(--text-muted)] hover:text-coral cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-[var(--text-muted)] gap-3 pt-3 border-t border-[var(--border-glass)]">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span>Passed</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-coral inline-block" />
            <span>Last Reported</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-ivory border border-navy/30 inline-block" />
            <span>Upcoming Stop</span>
          </span>
        </div>
        <span className="text-[11px]">Click any station node to inspect timetable details</span>
      </div>
    </GlassCard>
  );
};
