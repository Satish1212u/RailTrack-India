"use client";

import React from "react";
import Link from "next/link";
import { TrainRouteResult } from "@/types/railway";
import { Route, Clock, ArrowRight, ExternalLink } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";

interface AgentRouteCardProps {
  route: TrainRouteResult;
}

export function AgentRouteCard({ route }: AgentRouteCardProps) {
  const displayStops = route.stops.slice(0, 6);

  return (
    <div className="mt-3 p-4 border border-gray-200 bg-white rounded-xl shadow-md text-gray-900">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-coral-600" />
          <span className="text-xs font-black text-gray-900">
            {route.trainName} (#{route.trainNumber}) Timetable
          </span>
        </div>
        <span className="text-[11px] text-gray-700 font-bold font-mono">
          {route.stops.length} Stops • {route.totalDistanceKm} km
        </span>
      </div>

      <div className="space-y-2 mb-3">
        {displayStops.map((stop) => (
          <div
            key={stop.stopNumber}
            className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg bg-gray-50 border border-gray-200"
          >
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] text-gray-900 font-black font-mono">
                {stop.stopNumber}
              </span>
              <div>
                <div className="font-extrabold text-gray-900">
                  {stop.station.name}
                </div>
                <div className="text-[10px] text-gray-700 font-bold font-mono">
                  {stop.station.code} • PF {stop.platform || "1"}
                </div>
              </div>
            </div>

            <div className="text-right font-mono text-[11px]">
              <div className="text-gray-900 font-extrabold">
                {stop.scheduledArrival === "START" ? "Origin" : stop.scheduledArrival}
                <span className="text-gray-400 mx-1">→</span>
                {stop.scheduledDeparture === "END" ? "Terminus" : stop.scheduledDeparture}
              </div>
              {stop.haltMinutes ? (
                <div className="text-[10px] text-amber-800 font-extrabold">
                  {stop.haltMinutes}m halt
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {route.stops.length > 6 && (
        <p className="text-[11px] text-gray-700 font-bold text-center mb-3">
          + {route.stops.length - 6} more intermediate stations on this route
        </p>
      )}

      <Link href={`/train/${encodeURIComponent(route.trainNumber)}`} className="block">
        <GlassButton variant="ghost" size="sm" className="w-full text-xs py-1.5 gap-1.5 border border-gray-300 text-gray-900 hover:bg-gray-100 font-bold bg-white">
          <ExternalLink className="w-3.5 h-3.5 text-gray-700" />
          View Full Interactive Route Timetable
        </GlassButton>
      </Link>
    </div>
  );
}
