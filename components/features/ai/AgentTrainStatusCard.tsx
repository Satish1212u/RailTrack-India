"use client";

import React from "react";
import Link from "next/link";
import { TrainStatusResult } from "@/types/railway";
import { Train, Clock, MapPin, ArrowRight, Navigation } from "lucide-react";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { GlassButton } from "@/components/ui/GlassButton";
import { formatDelay } from "@/lib/utils";

interface AgentTrainStatusCardProps {
  status: TrainStatusResult;
}

export function AgentTrainStatusCard({ status }: AgentTrainStatusCardProps) {
  const delayInfo = formatDelay(status.delayMinutes);
  const isDelayed = typeof status.delayMinutes === "number" && status.delayMinutes > 0;

  return (
    <div className="mt-3 p-4 border border-gray-200 bg-white rounded-xl shadow-md text-gray-900 relative overflow-hidden">
      {status.freshness !== "LIVE" && (
        <strong className="text-[11px] text-amber-800 block mb-1.5">
          {status.freshness === "FIXTURE" ? "Demo journey (simulated)" : "Cached report"}
        </strong>
      )}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-coral-50 border border-coral-200 flex items-center justify-center text-coral-600">
            <Train className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-extrabold text-coral-600 text-sm tracking-wide">
                #{status.trainNumber}
              </span>
              <span className="text-xs font-black text-gray-900 break-words">
                {status.trainName}
              </span>
            </div>
            <p className="text-[11px] text-gray-700 flex items-center gap-1.5 mt-0.5 font-bold">
              <span>{status.source.name || status.source.code}</span>
              <ArrowRight className="w-3 h-3 text-gray-400" />
              <span>{status.destination.name || status.destination.code}</span>
            </p>
          </div>
        </div>

        <GlassBadge
          variant={isDelayed ? "delayed" : status.delayMinutes === null ? "neutral" : "on-time"}
          className="shrink-0 text-[10px] font-bold"
        >
          {delayInfo.text}
        </GlassBadge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
        <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
          <div className="text-[10px] text-gray-700 uppercase tracking-wider font-extrabold flex items-center gap-1">
            <MapPin className="w-3 h-3 text-coral-600" /> Last Reported
          </div>
          <div className="text-xs font-black text-gray-900 mt-1 truncate">
            {status.currentStation?.name || "Awaiting report"}
          </div>
          <div className="text-[11px] text-gray-700 font-bold font-mono">
            {status.currentStation?.code || "--"}
            {status.currentStation?.platform ? ` • PF ${status.currentStation.platform}` : ""}
          </div>
        </div>

        <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200">
          <div className="text-[10px] text-emerald-800 uppercase tracking-wider font-extrabold flex items-center gap-1">
            <Clock className="w-3 h-3 text-emerald-600" /> Next Station
          </div>
          <div className="text-xs font-black text-gray-900 mt-1 truncate">
            {status.nextStation?.name || status.destination.name}
          </div>
          <div className="text-[11px] text-emerald-700 font-extrabold font-mono">
            Expected: {status.nextStation?.expectedArrival || "--:--"}
          </div>
        </div>
      </div>

      <div className="space-y-1 mb-3">
        <div className="flex justify-between text-[11px] text-gray-700 font-mono font-bold">
          <span>Route Completed</span>
          <span className="text-coral-600 font-extrabold">{status.progressPercentage}%</span>
        </div>
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-coral transition-all duration-500 rounded-full"
            style={{ width: `${Math.min(100, Math.max(0, status.progressPercentage))}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-200">
        <Link href={`/train-status?train=${encodeURIComponent(status.trainNumber)}`} className="flex-1">
          <GlassButton variant="primary" size="sm" className="w-full text-xs py-1.5 gap-1.5 font-bold">
            <Navigation className="w-3.5 h-3.5" />
            Check status
          </GlassButton>
        </Link>
        <Link href={`/train/${encodeURIComponent(status.trainNumber)}`} className="flex-1">
          <GlassButton variant="ghost" size="sm" className="w-full text-xs py-1.5 gap-1.5 border border-gray-300 text-gray-900 hover:bg-gray-100 font-bold bg-white">
            <Clock className="w-3.5 h-3.5" />
            Full Schedule
          </GlassButton>
        </Link>
      </div>
    </div>
  );
}
