import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Train,
  Clock,
  Calendar,
  MapPin,
  ArrowRight,
  Bookmark,
  Share2,
  Activity,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { getRailwayProvider } from "@/lib/providers";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { GlassButton } from "@/components/ui/GlassButton";
import { JourneyTimeline } from "@/components/features/JourneyTimeline";
import { RailwayRouteMap } from "@/components/features/RailwayRouteMap";

interface TrainDetailsPageProps {
  params: Promise<{
    trainNumber: string;
  }>;
}

export async function generateMetadata({ params }: TrainDetailsPageProps) {
  const { trainNumber } = await params;
  return {
    title: `Train ${trainNumber} Details & Route — RailTrack India`,
    description: `Complete route stops, timetable schedule, running days and live status for train ${trainNumber}.`,
  };
}

export default async function TrainDetailsPage({
  params,
}: TrainDetailsPageProps) {
  const { trainNumber } = await params;
  if (!/^\d{5}$/.test(trainNumber)) notFound();
  const provider = getRailwayProvider();

  let routeData;
  try {
    routeData = await provider.getTrainRoute(trainNumber);
  } catch {
    return <section className="p-6 glass-panel rounded-2xl text-center space-y-4"><h1 className="font-bold text-xl">Timetable unavailable for {trainNumber}</h1><Link className="underline" href={'/train-status?train='+trainNumber}>Check running status</Link> · <a className="underline" href="https://enquiry.indianrail.gov.in/mntes/">View NTES ↗</a></section>;
  }

  const firstStop = routeData.stops[0];
  const lastStop = routeData.stops[routeData.stops.length - 1];

  return (
    <div className="w-full space-y-8 py-4">
      {/* Overview Hero Card */}
      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-glass)]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-coral/15 flex items-center justify-center text-coral shadow-coral-glow border border-coral/30">
              <Train className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-2xl text-[var(--text-primary)]">
                  {routeData.trainNumber}
                </span>
                <span className="font-bold text-xl text-[var(--text-primary)]">
                  {routeData.trainName}
                </span>
              </div>
              <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 mt-1">
                <span>{routeData.stops.length} Scheduled Stops</span>
                <span>•</span>
                <span>Total Distance: {routeData.totalDistanceKm} km</span>
                <span>•</span>
                <span>Duration: {routeData.totalDurationFormatted}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link href={`/train-status?train=${routeData.trainNumber}`}>
              <GlassButton variant="primary" size="md">
                <Activity className="w-4 h-4 mr-1.5" />
                Live Running Status
              </GlassButton>
            </Link>
          </div>
        </div>

        {/* Origin to Destination Banner */}
        <div className="py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Departure Station
            </span>
            <div className="text-xl font-black text-[var(--text-primary)] mt-0.5">
              {routeData.source.name} ({routeData.source.code})
            </div>
            <div className="text-xs text-coral font-bold mt-1">
              Dep: {firstStop.scheduledDeparture}
            </div>
          </div>

          <div className="md:col-span-2 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-bold text-coral">
              {routeData.totalDurationFormatted}
            </span>
            <div className="w-20 h-0.5 bg-coral/30 relative my-1">
              <div className="w-2 h-2 rounded-full bg-coral absolute right-0 -top-[3px]"></div>
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">
              {routeData.totalDistanceKm} km
            </span>
          </div>

          <div className="md:col-span-5 md:text-right">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Terminating Station
            </span>
            <div className="text-xl font-black text-[var(--text-primary)] mt-0.5">
              {routeData.destination.name} ({routeData.destination.code})
            </div>
            <div className="text-xs text-coral font-bold mt-1">
              Arr: {lastStop.scheduledArrival}
            </div>
          </div>
        </div>

        {/* Operating Days & Classes Bar */}
        <div className="pt-4 border-t border-[var(--border-glass)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider text-[10px] block">
              Operating Days
            </span>
            <span className="font-semibold text-[var(--text-primary)] mt-0.5 block">
              {routeData.operatingDays.join(", ")}
            </span>
          </div>

          <div>
            <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider text-[10px] block">
              Classes Available
            </span>
            <span className="font-semibold text-[var(--text-primary)] mt-0.5 block">
              {routeData.classesAvailable.join(", ")}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Interactive Route Map */}
      <section className="space-y-4">
        <h2 className="text-xl font-black text-[var(--text-primary)]">
          Geographical Route Map
        </h2>
        <RailwayRouteMap stops={routeData.stops} />
      </section>

      {/* Complete Station-by-Station Timetable */}
      <section className="space-y-4">
        <h2 className="text-xl font-black text-[var(--text-primary)]">
          Station Timetable & Halts ({routeData.stops.length} Stops)
        </h2>
        <GlassCard variant="elevated" className="p-4 md:p-6 border border-[var(--border-glass)]">
          <JourneyTimeline stops={routeData.stops} />
        </GlassCard>
      </section>
    </div>
  );
}
