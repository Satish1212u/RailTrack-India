import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BetweenStationsForm } from "@/components/features/BetweenStationsForm";
import { GlassCard } from "@/components/ui/GlassCard";
import { Train, Route, ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  FaqItem,
} from "@/lib/seo/schema";
import { getSitemapCorridors } from "@/lib/seo/programmaticCatalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Trains Between Stations — Direct Schedules & Timetables | RailTrack India",
  description:
    "Find all Indian Railway trains between two stations with scheduled departure and arrival times, travel duration, running days, coach classes, and live tracking links.",
  keywords: [
    "Train Between Stations",
    "Trains Between Two Stations India",
    "Direct Trains Search",
    "Train Schedule Between Cities",
  ],
  alternates: {
    canonical: absoluteUrl("/between-stations"),
  },
  openGraph: {
    title: "Trains Between Stations — Indian Railway Corridor Search",
    description:
      "Search verified trains connecting any two Indian railway stations with duration, classes, and live status.",
    url: absoluteUrl("/between-stations"),
    type: "website",
  },
};

const BETWEEN_FAQS: FaqItem[] = [
  {
    question: "Does Trains Between Stations match intermediate halts as well as origin/destination?",
    answer:
      "Yes. Verified multi-stop corridors and live provider search evaluate ordered intermediate halts so passengers boarding or alighting en route see accurate segment departures and arrivals.",
  },
  {
    question: "How can I open a shareable route page for a city pair?",
    answer:
      "Browse popular railway corridors below or open URLs such as /trains-between/ndls-to-dbg directly to inspect train lists, fastest journey durations, and return routes.",
  },
];

export default function BetweenStationsPage() {
  const corridors = getSitemapCorridors(15);

  return (
    <div className="w-full space-y-8 py-4">
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India Trains Between Stations Finder",
          description:
            "Search direct Indian Railway trains between stations with departure times, journey durations, and live tracking links.",
          path: "/between-stations",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Trains Between Stations", path: "/between-stations" },
        ])}
      />
      <JsonLd data={buildFaqSchema(BETWEEN_FAQS)} />

      <div className="max-w-2xl mx-auto text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Train className="w-3.5 h-3.5" />
          <span>DIRECT CORRIDOR SEARCH</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Trains Between <span className="text-coral">Stations</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Search direct schedules, operating frequencies and journey durations across Indian Railways.
        </p>
      </div>

      <BetweenStationsForm />

      <section className="space-y-4 pt-6 border-t border-[var(--border-glass)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-black text-[var(--text-primary)] flex items-center gap-2">
            <Route className="w-5 h-5 text-coral" />
            <span>High-Demand Railway Corridors</span>
          </h2>
          <Link
            href="/trains-between"
            className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1"
          >
            <span>All Route Guides</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {corridors.map((c) => (
            <Link key={c.slug} href={`/trains-between/${c.slug}`}>
              <GlassCard
                variant="interactive"
                className="p-4 border border-[var(--border-glass)] flex items-center justify-between text-xs"
              >
                <span className="font-bold text-[var(--text-primary)]">
                  {c.fromCode} <span className="text-coral">→</span> {c.toCode}
                </span>
                <span className="text-[var(--text-muted)] font-semibold">
                  {c.count}+ trains →
                </span>
              </GlassCard>
            </Link>
          ))}
        </div>
      </section>

      <SeoFaqSection title="Trains Between Stations FAQs" faqs={BETWEEN_FAQS} />
    </div>
  );
}
