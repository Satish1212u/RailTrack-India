import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Building2, ArrowRight } from "lucide-react";
import { StationBoardClient } from "@/components/features/pages/StationBoardClient";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  FaqItem,
} from "@/lib/seo/schema";
import { getIndexableStations } from "@/lib/seo/programmaticCatalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Live Station Board — Train Arrival & Departure India | RailTrack India",
  description:
    "Check live railway station arrival and departure boards across India. View incoming trains, platform assignments, scheduled vs expected timings, and delays.",
  keywords: [
    "Live Station Board",
    "Train Arrival and Departure",
    "Next Trains at Station",
    "Indian Railway Station Enquiry",
  ],
  alternates: {
    canonical: absoluteUrl("/station"),
  },
  openGraph: {
    title: "Live Station Board — Train Arrival & Departure | RailTrack India",
    description:
      "Live arrival and departure boards for New Delhi, Darbhanga, Mumbai Central, Howrah, Kanpur Central, and 400+ Indian railway junctions.",
    url: absoluteUrl("/station"),
    type: "website",
  },
};

const STATION_FAQS: FaqItem[] = [
  {
    question: "How does the Live Station Arrival and Departure Board work?",
    answer:
      "Enter any Indian Railway station name or station code (like NDLS, DBG, MMCT, HWH, CNB) to fetch upcoming arrivals and departures, expected delay minutes, and fallback directory matches when live station quota is limited.",
  },
  {
    question: "Where can I view permanent station pages with train lists and zone details?",
    answer:
      "Visit the Indian Railway Stations Directory or click any major junction card below to open its dedicated station profile with originating, terminating, and corridor connections.",
  },
];

export default function StationPage() {
  const featuredStations = getIndexableStations(12);

  return (
    <>
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India Live Station Arrival & Departure Board",
          description:
            "Query live train arrivals, expected departures, and delays at Indian Railway stations.",
          path: "/station",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Live Station Board", path: "/station" },
        ])}
      />
      <JsonLd data={buildFaqSchema(STATION_FAQS)} />

      <div className="space-y-2 mb-4 max-w-3xl mx-auto text-center">
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight flex items-center justify-center gap-2">
          <Building2 className="w-7 h-7 text-coral shrink-0" />
          <span>
            Live Station <span className="text-coral">Arrival & Departure</span>
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Inspect live arrival and departure boards across Indian Railways stations or explore permanent station timetable directories.
        </p>
      </div>

      <StationBoardClient />

      <div className="mt-12 space-y-8 border-t border-[var(--border-glass)] pt-8">
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-black text-[var(--text-primary)]">
              Dedicated Railway Station Profiles
            </h2>
            <Link
              href="/stations"
              className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1"
            >
              <span>Explore All Stations</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {featuredStations.map((stn) => (
              <Link key={stn.code} href={`/stations/${stn.code}`}>
                <GlassCard
                  variant="interactive"
                  className="p-4 border border-[var(--border-glass)] h-full"
                >
                  <div className="font-extrabold text-sm text-coral">
                    {stn.code}
                  </div>
                  <div className="font-bold text-xs text-[var(--text-primary)] truncate mt-0.5">
                    {stn.name}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1">
                    {stn.state || "India"} • {stn.zone || "IR"}
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>

        <SeoFaqSection title="Live Station Board FAQs" faqs={STATION_FAQS} />
      </div>
    </>
  );
}
