import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  Building2,
  MapPin,
  Train,
  ArrowRight,
  Radio,
  Route,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildTrainStationSchema,
} from "@/lib/seo/schema";
import {
  formatCorridorSlug,
  getIndexableStations,
  getStationSeoProfile,
} from "@/lib/seo/programmaticCatalog";

export const revalidate = 86400;

interface StationProfilePageProps {
  params: Promise<{
    code: string;
  }>;
}

export async function generateStaticParams() {
  return getIndexableStations(100).map((s) => ({ code: s.code }));
}

export async function generateMetadata({
  params,
}: StationProfilePageProps): Promise<Metadata> {
  const { code } = await params;
  const profile = getStationSeoProfile(code);
  if (!profile) {
    return {
      title: "Railway Station Not Found — RailTrack India",
      robots: { index: false, follow: false },
    };
  }

  const { station, originatingTrains, terminatingTrains, isIndexable } = profile;
  const title = `${station.name} (${station.code}) Railway Station — Trains, Live Board & Routes | RailTrack India`;
  const description = `Explore ${station.name} (${station.code}) railway station${station.state ? ` in ${station.state}` : ""}: ${originatingTrains.length} originating trains, ${terminatingTrains.length} terminating trains, live arrivals & departures, and direct corridors.`;

  return {
    title,
    description,
    keywords: [
      `${station.name} railway station`,
      `${station.code} live station board`,
      `${station.code} train arrival departure`,
      `trains from ${station.name}`,
    ],
    alternates: {
      canonical: absoluteUrl(`/stations/${station.code}`),
    },
    robots: isIndexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/stations/${station.code}`),
      type: "website",
    },
  };
}

export default async function StationProfilePage({
  params,
}: StationProfilePageProps) {
  const { code } = await params;
  const cleanUpper = code.trim().toUpperCase();
  if (code !== cleanUpper) {
    permanentRedirect(`/stations/${encodeURIComponent(cleanUpper)}`);
  }

  const profile = getStationSeoProfile(cleanUpper);
  if (!profile) notFound();

  const {
    station,
    originatingTrains,
    terminatingTrains,
    verifiedHaltingTrains,
    popularDestinations,
    nearbyOrSameZoneStations,
    faqs,
  } = profile;

  const pagePath = `/stations/${station.code}`;

  return (
    <div className="w-full space-y-8 py-4">
      <JsonLd data={buildTrainStationSchema(station, pagePath)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Stations", path: "/stations" },
          { name: `${station.name} (${station.code})`, path: pagePath },
        ])}
      />
      <JsonLd data={buildFaqSchema(faqs)} />

      <nav aria-label="Breadcrumb" className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 flex-wrap">
        <Link href="/" className="hover:text-coral">
          Home
        </Link>
        <span>/</span>
        <Link href="/stations" className="hover:text-coral">
          Stations
        </Link>
        <span>/</span>
        <span className="font-semibold text-[var(--text-primary)]">
          {station.name} ({station.code})
        </span>
      </nav>

      {/* Station Overview Card */}
      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
              <Building2 className="w-3.5 h-3.5" />
              <span>{station.zone || "Indian Railways"} Station Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
              {station.name} (<span className="text-coral">{station.code}</span>) Railway Station
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {station.state ? `${station.state} • ` : ""}
              {station.zone ? `${station.zone} Zone • ` : ""}
              {profile.totalConnectedCount} cataloged train connections
              {station.coordinates
                ? ` • Geo: ${station.coordinates.latitude.toFixed(2)}°N, ${station.coordinates.longitude.toFixed(2)}°E`
                : ""}
            </p>
          </div>

          <Link href={`/station?code=${station.code}`}>
            <GlassButton variant="primary" size="md">
              <Radio className="w-4 h-4 mr-1.5" />
              Check Live Arrivals & Departures
            </GlassButton>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-glass)] text-center">
          <div className="glass-panel rounded-xl p-3">
            <div className="text-lg font-black text-coral">
              {originatingTrains.length}+
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Originating Trains
            </div>
          </div>
          <div className="glass-panel rounded-xl p-3">
            <div className="text-lg font-black text-coral">
              {terminatingTrains.length}+
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Terminating Trains
            </div>
          </div>
          <div className="glass-panel rounded-xl p-3">
            <div className="text-lg font-black text-[var(--text-primary)]">
              {verifiedHaltingTrains.length}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Verified Express Halts
            </div>
          </div>
          <div className="glass-panel rounded-xl p-3">
            <div className="text-lg font-black text-[var(--text-primary)]">
              {station.zone || "IR"}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">
              Railway Zone
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Popular Direct Corridors from this Station */}
      {popularDestinations.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <Route className="w-5 h-5 text-coral" />
            <span>Direct Train Corridors from {station.name} ({station.code})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {popularDestinations.map((dest) => (
              <Link
                key={dest.code}
                href={`/trains-between/${formatCorridorSlug(station.code, dest.code)}`}
              >
                <GlassCard
                  variant="interactive"
                  className="p-4 border border-[var(--border-glass)] flex items-center justify-between text-xs h-full"
                >
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      {station.code} → <span className="text-coral">{dest.code}</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate max-w-[160px]">
                      To {dest.name}
                    </div>
                  </div>
                  <span className="font-bold text-coral shrink-0">
                    {dest.count} →
                  </span>
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Verified Express Trains Stopping at Station */}
      {verifiedHaltingTrains.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <Train className="w-5 h-5 text-coral" />
            <span>Featured Express Trains Stopping at {station.code}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {verifiedHaltingTrains.map((tr) => (
              <GlassCard
                key={tr.trainNumber}
                className="p-4 border border-[var(--border-glass)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <Link
                    href={`/train/${tr.trainNumber}`}
                    className="font-extrabold text-sm text-coral hover:underline"
                  >
                    {tr.trainNumber} — {tr.trainName}
                  </Link>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {tr.source.code} → {tr.destination.code} • {tr.operatingDays.join(", ")}
                  </div>
                </div>
                <Link
                  href={`/train-status?train=${tr.trainNumber}&from=${station.code}`}
                  className="text-xs font-bold text-coral hover:underline shrink-0 inline-flex items-center gap-1"
                >
                  <span>Live</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      {/* Originating & Terminating Catalog Trains */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {originatingTrains.length > 0 && (
          <GlassCard className="p-5 border border-[var(--border-glass)] space-y-3">
            <h2 className="font-black text-base text-[var(--text-primary)]">
              Trains Originating at {station.name} ({station.code})
            </h2>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {originatingTrains.slice(0, 20).map((t) => (
                <div
                  key={t.trainNumber}
                  className="p-2.5 rounded-xl glass-panel flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/train/${t.trainNumber}`}
                      className="font-bold text-[var(--text-primary)] hover:text-coral truncate block"
                    >
                      <span className="text-coral font-extrabold">{t.trainNumber}</span>{" "}
                      {t.trainName}
                    </Link>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Dep {t.departureTime} → {t.destination.name} ({t.destination.code})
                    </span>
                  </div>
                  <Link
                    href={`/train-status?train=${t.trainNumber}`}
                    className="text-coral font-bold shrink-0"
                  >
                    Live →
                  </Link>
                </div>
              ))}
            </div>
          </GlassCard>
        )}

        {terminatingTrains.length > 0 && (
          <GlassCard className="p-5 border border-[var(--border-glass)] space-y-3">
            <h2 className="font-black text-base text-[var(--text-primary)]">
              Trains Terminating at {station.name} ({station.code})
            </h2>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {terminatingTrains.slice(0, 20).map((t) => (
                <div
                  key={t.trainNumber}
                  className="p-2.5 rounded-xl glass-panel flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/train/${t.trainNumber}`}
                      className="font-bold text-[var(--text-primary)] hover:text-coral truncate block"
                    >
                      <span className="text-coral font-extrabold">{t.trainNumber}</span>{" "}
                      {t.trainName}
                    </Link>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      From {t.source.name} ({t.source.code}) • Arr {t.arrivalTime}
                    </span>
                  </div>
                  <Link
                    href={`/train-status?train=${t.trainNumber}`}
                    className="text-coral font-bold shrink-0"
                  >
                    Live →
                  </Link>
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>

      {/* Same Zone / State Stations */}
      {nearbyOrSameZoneStations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-coral" />
            <span>Other Stations in {station.state || station.zone}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {nearbyOrSameZoneStations.map((other) => (
              <Link
                key={other.code}
                href={`/stations/${other.code}`}
                className="px-3 py-1.5 rounded-xl glass-panel text-xs font-semibold hover:text-coral"
              >
                {other.name} ({other.code})
              </Link>
            ))}
          </div>
        </section>
      )}

      <SeoFaqSection
        title={`${station.name} (${station.code}) Station FAQs`}
        faqs={faqs}
      />
    </div>
  );
}
