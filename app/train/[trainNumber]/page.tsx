import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Train,
  Activity,
  ShieldCheck,
  Route,
  Building2,
  ArrowRight,
  Clock,
} from "lucide-react";
import { getRailwayProvider } from "@/lib/providers";
import { CatalogRailwayProvider } from "@/lib/providers/catalogProvider";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { JourneyTimeline } from "@/components/features/JourneyTimeline";
import { RailwayRouteMap } from "@/components/features/RailwayRouteMap";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl, buildLanguageAlternates } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildTrainTripSchema,
  FaqItem,
} from "@/lib/seo/schema";
import {
  formatCorridorSlug,
  getCatalogTrainSummaryForSeo,
  getRelatedTrains,
  getVerifiedTrainNumbers,
  isTrainPageIndexable,
} from "@/lib/seo/programmaticCatalog";
import { TrainRouteResult } from "@/types/railway";

export const revalidate = 3600;

interface TrainDetailsPageProps {
  params: Promise<{
    trainNumber: string;
  }>;
}

export async function generateStaticParams() {
  return getVerifiedTrainNumbers().map((trainNumber) => ({ trainNumber }));
}

async function resolveTrainRoute(trainNumber: string): Promise<TrainRouteResult | null> {
  if (VERIFIED_SCHEDULES[trainNumber]) {
    return new CatalogRailwayProvider().getTrainRoute(trainNumber);
  }
  try {
    return await getRailwayProvider().getTrainRoute(trainNumber);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: TrainDetailsPageProps): Promise<Metadata> {
  const { trainNumber } = await params;
  if (!/^\d{5}$/.test(trainNumber)) {
    return {
      title: "Invalid Train Number — RailTrack India",
      robots: { index: false, follow: false },
    };
  }

  const routeData = await resolveTrainRoute(trainNumber);
  const catalogFallback = getCatalogTrainSummaryForSeo(trainNumber);

  if (!routeData && !catalogFallback) {
    return {
      title: `Train ${trainNumber} Not Found — RailTrack India`,
      robots: { index: false, follow: true },
    };
  }

  const name = routeData?.trainName || catalogFallback!.trainName;
  const src = routeData?.source || catalogFallback!.source;
  const dst = routeData?.destination || catalogFallback!.destination;
  const indexable = routeData ? isTrainPageIndexable(routeData) : false;
  const isVerified = Boolean(VERIFIED_SCHEDULES[trainNumber]);

  const title = `${trainNumber} ${name} (${src.code} to ${dst.code}) Schedule, Route & Live Status | RailTrack India`;
  const description = routeData
    ? `Complete route map, ${routeData.stops.length} scheduled stops, ${routeData.totalDistanceKm} km timetable, ${routeData.operatingDays.join(", ")} running days, and live status for ${trainNumber} ${name} (${src.name} to ${dst.name}).`
    : `View ${trainNumber} ${name} overview (${src.name} ${src.code} to ${dst.name} ${dst.code}) and check live running status on RailTrack India.`;

  return {
    title,
    description,
    keywords: [
      `${trainNumber} train status`,
      `${trainNumber} route`,
      `${trainNumber} schedule`,
      `${name} live running status`,
      `${src.name} to ${dst.name} train`,
    ],
    alternates: isVerified
      ? buildLanguageAlternates(`/train/${trainNumber}`, `/hi/train/${trainNumber}`)
      : { canonical: absoluteUrl(`/train/${trainNumber}`) },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/train/${trainNumber}`),
      type: "website",
    },
  };
}

export default async function TrainDetailsPage({
  params,
}: TrainDetailsPageProps) {
  const { trainNumber } = await params;
  if (!/^\d{5}$/.test(trainNumber)) notFound();

  const routeData = await resolveTrainRoute(trainNumber);
  if (!routeData) {
    return (
      <section className="p-6 glass-panel rounded-2xl text-center space-y-4">
        <h1 className="font-bold text-xl">
          Timetable unavailable for {trainNumber}
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Verified station stops could not be loaded for this train number. You can try live lookup or verify on NTES directly.
        </p>
        <div className="flex items-center justify-center gap-4 text-xs font-bold">
          <Link className="underline text-coral" href={`/train-status?train=${trainNumber}`}>
            Check live running status
          </Link>
          <a
            className="underline"
            href="https://enquiry.indianrail.gov.in/mntes/"
            target="_blank"
            rel="noreferrer"
          >
            View NTES ↗
          </a>
        </div>
      </section>
    );
  }

  const firstStop = routeData.stops[0];
  const lastStop = routeData.stops[routeData.stops.length - 1];
  const indexable = isTrainPageIndexable(routeData);
  const isVerified = Boolean(VERIFIED_SCHEDULES[routeData.trainNumber]);
  const corridorSlug = formatCorridorSlug(
    routeData.source.code,
    routeData.destination.code
  );
  const reverseSlug = formatCorridorSlug(
    routeData.destination.code,
    routeData.source.code
  );
  const relatedTrains = getRelatedTrains(routeData, 6);

  const trainFaqs: FaqItem[] = [
    {
      question: `What is the route and total distance of ${routeData.trainNumber} ${routeData.trainName}?`,
      answer: `${routeData.trainNumber} ${routeData.trainName} runs from ${routeData.source.name} (${routeData.source.code}) to ${routeData.destination.name} (${routeData.destination.code}), covering ${routeData.totalDistanceKm} km across ${routeData.stops.length} listed stops in approximately ${routeData.totalDurationFormatted}.`,
    },
    {
      question: `On which days does train ${routeData.trainNumber} operate?`,
      answer: `Operating schedule for ${routeData.trainNumber} ${routeData.trainName}: ${routeData.operatingDays.join(", ")}. Always confirm special holiday advisories on official NTES before travel.`,
    },
    {
      question: `How can I check live running status today for ${routeData.trainNumber}?`,
      answer: `Click the Live Running Status button above to query observed current location, real-time delay in minutes, previous/next station halt, and expected arrival times on RailTrack India.`,
    },
    {
      question: `What departure and arrival timings does ${routeData.trainNumber} follow?`,
      answer: `${routeData.trainNumber} is scheduled to depart ${routeData.source.name} (${routeData.source.code}) at ${firstStop?.scheduledDeparture || "--:--"} IST and arrive at ${routeData.destination.name} (${routeData.destination.code}) at ${lastStop?.scheduledArrival || "--:--"} IST.`,
    },
  ];

  return (
    <div className="w-full space-y-8 py-4">
      <JsonLd data={buildTrainTripSchema(routeData, `/train/${routeData.trainNumber}`)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Trains", path: "/between-stations" },
          {
            name: `${routeData.source.code} to ${routeData.destination.code}`,
            path: `/trains-between/${corridorSlug}`,
          },
          {
            name: `${routeData.trainNumber} ${routeData.trainName}`,
            path: `/train/${routeData.trainNumber}`,
          },
        ])}
      />
      <JsonLd data={buildFaqSchema(trainFaqs)} />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-coral">
          Home
        </Link>
        <span>/</span>
        <Link href={`/trains-between/${corridorSlug}`} className="hover:text-coral">
          {routeData.source.code} to {routeData.destination.code} Trains
        </Link>
        <span>/</span>
        <span className="font-semibold text-[var(--text-primary)]">
          {routeData.trainNumber}
        </span>
      </nav>

      {/* Overview Hero Card */}
      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-glass)]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-coral/15 flex items-center justify-center text-coral shadow-coral-glow border border-coral/30 shrink-0">
              <Train className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-black text-xl sm:text-2xl text-[var(--text-primary)] tracking-tight">
                <span className="text-coral">{routeData.trainNumber}</span>{" "}
                {routeData.trainName} — Route & Schedule
              </h1>
              <div className="text-xs text-[var(--text-muted)] flex items-center flex-wrap gap-2 mt-1">
                <span>{routeData.stops.length} Scheduled Stops</span>
                <span>•</span>
                <span>Total Distance: {routeData.totalDistanceKm} km</span>
                <span>•</span>
                <span>Duration: {routeData.totalDurationFormatted}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {routeData.dataSource} ({routeData.freshness})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isVerified && (
              <Link
                href={`/hi/train/${routeData.trainNumber}`}
                className="px-3 py-2 rounded-xl glass-panel text-xs font-bold text-[var(--text-secondary)] hover:text-coral"
              >
                हिंदी में देखें
              </Link>
            )}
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
            <Link
              href={`/stations/${routeData.source.code}`}
              className="text-xl font-black text-[var(--text-primary)] hover:text-coral mt-0.5 block"
            >
              {routeData.source.name} ({routeData.source.code})
            </Link>
            <div className="text-xs text-coral font-bold mt-1">
              Dep: {firstStop?.scheduledDeparture || "--:--"} IST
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
            <Link
              href={`/stations/${routeData.destination.code}`}
              className="text-xl font-black text-[var(--text-primary)] hover:text-coral mt-0.5 block"
            >
              {routeData.destination.name} ({routeData.destination.code})
            </Link>
            <div className="text-xs text-coral font-bold mt-1">
              Arr: {lastStop?.scheduledArrival || "--:--"} IST
            </div>
          </div>
        </div>

        {/* Operating Days, Classes & Freshness Note */}
        <div className="pt-4 border-t border-[var(--border-glass)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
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

          <div>
            <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider text-[10px] block">
              Schedule Verification
            </span>
            <span className="font-semibold text-[var(--text-secondary)] mt-0.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-coral" />
              {indexable
                ? "Scheduled timetable verified (check Live Status for real-time delay)"
                : "Catalog endpoint summary (use Live Status or NTES for full halts)"}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Interactive Route Map */}
      <section className="space-y-4">
        <h2 className="text-xl font-black text-[var(--text-primary)]">
          Geographical Route Map ({routeData.source.code} → {routeData.destination.code})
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

      {/* Related Corridor & Station Internal Links */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <Route className="w-5 h-5 text-coral" />
            <span>Related Trains & Corridor Links</span>
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link href={`/trains-between/${corridorSlug}`} className="text-coral hover:underline">
              All {routeData.source.code} → {routeData.destination.code} Trains
            </Link>
            <Link href={`/trains-between/${reverseSlug}`} className="text-coral hover:underline">
              Return {routeData.destination.code} → {routeData.source.code}
            </Link>
            <Link href={`/stations/${routeData.source.code}`} className="text-[var(--text-secondary)] hover:text-coral inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {routeData.source.code} Station
            </Link>
            <Link href={`/stations/${routeData.destination.code}`} className="text-[var(--text-secondary)] hover:text-coral inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {routeData.destination.code} Station
            </Link>
          </div>
        </div>

        {relatedTrains.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {relatedTrains.map((rel) => (
              <Link key={rel.trainNumber} href={`/train/${rel.trainNumber}`}>
                <GlassCard
                  variant="interactive"
                  className="p-4 border border-[var(--border-glass)] h-full space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-extrabold text-coral">
                    <span>{rel.trainNumber}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                  <div className="font-bold text-xs text-[var(--text-primary)] line-clamp-1">
                    {rel.trainName}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {rel.source.code} → {rel.destination.code} • {rel.durationFormatted}
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        )}
      </section>

      <SeoFaqSection
        title={`${routeData.trainNumber} ${routeData.trainName} — Frequently Asked Questions`}
        faqs={trainFaqs}
      />
    </div>
  );
}
