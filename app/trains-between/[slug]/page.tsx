import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  Route,
  Train,
  Clock,
  ArrowRight,
  ArrowLeftRight,
  Activity,
  Building2,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildRouteItemListSchema,
} from "@/lib/seo/schema";
import {
  getCorridorSeoProfile,
  getSitemapCorridors,
  parseCorridorSlug,
} from "@/lib/seo/programmaticCatalog";

export const revalidate = 86400;

interface CorridorPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  return getSitemapCorridors(80).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: CorridorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsed = parseCorridorSlug(slug);
  if (!parsed) {
    return {
      title: "Railway Corridor Not Found — RailTrack India",
      robots: { index: false, follow: false },
    };
  }

  const profile = getCorridorSeoProfile(parsed.fromCode, parsed.toCode);
  if (!profile) {
    return {
      title: "Railway Corridor Not Found — RailTrack India",
      robots: { index: false, follow: false },
    };
  }

  const { from, to, trains, fastestDuration, isIndexable } = profile;
  const title = `Trains from ${from.name} (${from.code}) to ${to.name} (${to.code}) — Schedule & Live Status | RailTrack India`;
  const description = `Compare ${trains.length} train${trains.length === 1 ? "" : "s"} between ${from.name} (${from.code}) and ${to.name} (${to.code}). Check departure times, arrival timings${fastestDuration ? `, durations from ${fastestDuration}` : ""}, coach classes, and live running status.`;

  return {
    title,
    description,
    keywords: [
      `${from.name} to ${to.name} train`,
      `${from.code} to ${to.code} trains`,
      `trains between ${from.code} and ${to.code}`,
    ],
    alternates: {
      canonical: absoluteUrl(`/trains-between/${profile.slug}`),
    },
    robots: isIndexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/trains-between/${profile.slug}`),
      type: "website",
    },
  };
}

export default async function CorridorPage({ params }: CorridorPageProps) {
  const { slug } = await params;
  const parsed = parseCorridorSlug(slug);
  if (!parsed) notFound();

  const profile = getCorridorSeoProfile(parsed.fromCode, parsed.toCode);
  if (!profile) notFound();

  if (slug !== profile.slug) {
    permanentRedirect(`/trains-between/${profile.slug}`);
  }

  const pagePath = `/trains-between/${profile.slug}`;
  const { from, to, trains, fastestDuration, classesAvailable, reverseSlug, faqs } =
    profile;

  return (
    <div className="w-full space-y-8 py-4">
      <JsonLd data={buildRouteItemListSchema(from, to, trains, pagePath)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Trains Between Stations", path: "/between-stations" },
          { name: `${from.code} to ${to.code}`, path: pagePath },
        ])}
      />
      <JsonLd data={buildFaqSchema(faqs)} />

      <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 flex-wrap">
        <Link href="/" className="hover:text-coral">
          Home
        </Link>
        <span>/</span>
        <Link href="/trains-between" className="hover:text-coral">
          Corridors
        </Link>
        <span>/</span>
        <span className="font-semibold text-[var(--text-primary)]">
          {from.code} to {to.code}
        </span>
      </nav>

      {/* Route Summary Banner */}
      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
              <Route className="w-3.5 h-3.5" />
              <span>TRAINS BETWEEN STATIONS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
              Trains from {from.name} ({from.code}) to {to.name} (
              <span className="text-coral">{to.code}</span>)
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {trains.length} scheduled corridor train{trains.length === 1 ? "" : "s"} found
              {fastestDuration ? ` • Fastest listed duration: ${fastestDuration}` : ""}
              {classesAvailable.length > 0 ? ` • Classes: ${classesAvailable.join(", ")}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/trains-between/${reverseSlug}`}>
              <GlassButton variant="secondary" size="md">
                <ArrowLeftRight className="w-4 h-4 mr-1.5" />
                {to.code} → {from.code}
              </GlassButton>
            </Link>
            <Link href="/between-stations">
              <GlassButton variant="primary" size="md">
                Change Stations
              </GlassButton>
            </Link>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border-glass)] flex flex-wrap gap-4 text-xs font-bold">
          <Link
            href={`/stations/${from.code}`}
            className="text-[var(--text-secondary)] hover:text-coral inline-flex items-center gap-1"
          >
            <Building2 className="w-3.5 h-3.5 text-coral" />
            <span>{from.name} ({from.code}) Station Guide</span>
          </Link>
          <Link
            href={`/stations/${to.code}`}
            className="text-[var(--text-secondary)] hover:text-coral inline-flex items-center gap-1"
          >
            <Building2 className="w-3.5 h-3.5 text-coral" />
            <span>{to.name} ({to.code}) Station Guide</span>
          </Link>
        </div>
      </GlassCard>

      {/* Trains List */}
      {trains.length === 0 ? (
        <GlassCard className="p-6 text-center space-y-3 border border-[var(--border-glass)]">
          <p className="text-sm font-bold text-[var(--text-primary)]">
            No direct origin-to-destination match found in catalog between {from.code} and {to.code}.
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Use live Between Stations enquiry or check official NTES for connecting trains and intermediate halts.
          </p>
          <Link
            href="/between-stations"
            className="inline-flex items-center gap-1 text-xs font-bold text-coral hover:underline"
          >
            <span>Open Live Corridor Search</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </GlassCard>
      ) : (
        <section className="space-y-4">
          <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <Train className="w-5 h-5 text-coral" />
            <span>Scheduled Trains ({trains.length})</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trains.map((t) => (
              <GlassCard
                key={t.trainNumber}
                variant="interactive"
                className="p-5 border border-[var(--border-glass)] space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-lg text-coral">
                        {t.trainNumber}
                      </span>
                      <span className="font-bold text-base text-[var(--text-primary)]">
                        {t.trainName}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-1">
                      Full Run: {t.source.name} ({t.source.code}) → {t.destination.name} (
                      {t.destination.code})
                    </div>
                  </div>
                  {t.type && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-coral/15 text-coral border border-coral/30 shrink-0">
                      {t.type}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-xl glass-panel text-xs text-center">
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold">
                      {t.fromStationCode} Dep
                    </div>
                    <div className="font-extrabold text-[var(--text-primary)]">
                      {t.fromDepartureTime}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3 text-coral" />
                      Duration
                    </div>
                    <div className="font-bold text-coral">
                      {t.durationFormatted}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold">
                      {t.toStationCode} Arr
                    </div>
                    <div className="font-extrabold text-[var(--text-primary)]">
                      {t.toArrivalTime}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-[var(--border-glass)]">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Days: {t.runningDays.join(", ")} • {t.classes.join(", ") || "Check classes"}
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/train/${t.trainNumber}`}
                      className="font-semibold text-[var(--text-secondary)] hover:text-coral"
                    >
                      Full Timetable
                    </Link>
                    <Link
                      href={`/train-status?train=${t.trainNumber}&from=${t.fromStationCode}&to=${t.toStationCode}`}
                      className="font-bold text-coral hover:underline inline-flex items-center gap-1"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>Live Status</span>
                    </Link>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      <SeoFaqSection
        title={`${from.code} to ${to.code} Train Route FAQs`}
        faqs={faqs}
      />
    </div>
  );
}
