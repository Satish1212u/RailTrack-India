import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Building2, ArrowRight, Radio } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { getIndexableStations } from "@/lib/seo/programmaticCatalog";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Indian Railway Stations Directory & Live Boards | RailTrack India",
  description:
    "Explore major Indian Railway junctions by station code, state, and zone. View connected trains, direct corridor destinations, and live arrival & departure boards.",
  keywords: [
    "Indian Railway Station List",
    "Station Code Directory India",
    "Live Station Board",
    "Railway Junction Timetables",
  ],
  alternates: {
    canonical: absoluteUrl("/stations"),
  },
  openGraph: {
    title: "Indian Railway Stations Directory | RailTrack India",
    description:
      "Directory of major Indian Railway stations with station codes, zones, originating trains, and live arrival/departure boards.",
    url: absoluteUrl("/stations"),
    type: "website",
  },
};

export default function StationsDirectoryPage() {
  const stations = getIndexableStations(120);

  return (
    <div className="w-full space-y-8 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Stations Directory", path: "/stations" },
        ])}
      />

      <div className="max-w-3xl space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Building2 className="w-3.5 h-3.5" />
          <span>STATION PROFILES & LIVE BOARDS</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Major Indian Railway <span className="text-coral">Stations</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Browse high-traffic railway junctions across Indian Railways zones. Each station page provides verified coordinates, zone info, originating/terminating trains, and quick access to the Live Station Board.
        </p>
        <div className="pt-1">
          <Link
            href="/station"
            className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1.5"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Open Interactive Live Station Board Search →</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {stations.map((stn) => (
          <Link key={stn.code} href={`/stations/${stn.code}`}>
            <GlassCard
              variant="interactive"
              className="p-4 border border-[var(--border-glass)] h-full flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-black text-base text-coral">
                    {stn.code}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                </div>
                <h2 className="font-bold text-sm text-[var(--text-primary)] mt-1">
                  {stn.name}
                </h2>
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {stn.state || "India"} • {stn.zone || "IR Zone"}
              </div>
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
