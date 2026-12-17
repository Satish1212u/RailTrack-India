import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Route, ArrowRight, Search } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { getSitemapCorridors } from "@/lib/seo/programmaticCatalog";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Popular Indian Railway Routes & Trains Between Cities | RailTrack India",
  description:
    "Browse major Indian Railway city-to-city train corridors with direct train schedules, travel durations, classes, and live running status links.",
  keywords: [
    "Train Between Stations",
    "Indian Railway Corridors",
    "City to City Trains India",
  ],
  alternates: {
    canonical: absoluteUrl("/trains-between"),
  },
  openGraph: {
    title: "Indian Railway Route Guides & Corridors | RailTrack India",
    description:
      "Explore high-demand direct railway corridors across India with departure schedules and live status links.",
    url: absoluteUrl("/trains-between"),
    type: "website",
  },
};

export default function CorridorDirectoryPage() {
  const corridors = getSitemapCorridors(120);

  return (
    <div className="w-full space-y-8 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Railway Corridors", path: "/trains-between" },
        ])}
      />

      <div className="max-w-3xl space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Route className="w-3.5 h-3.5" />
          <span>VERIFIED CORRIDOR GUIDES</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Indian Railway <span className="text-coral">Train Corridors</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Compare direct trains between major Indian Railway hubs. Select any route below or use the interactive finder for custom station pairs.
        </p>
        <div className="pt-1">
          <Link
            href="/between-stations"
            className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1.5"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Open Custom Trains Between Stations Search →</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {corridors.map((c) => (
          <Link key={c.slug} href={`/trains-between/${c.slug}`}>
            <GlassCard
              variant="interactive"
              className="p-4 border border-[var(--border-glass)] flex items-center justify-between text-xs h-full"
            >
              <div>
                <div className="font-black text-sm text-[var(--text-primary)]">
                  {c.fromCode} <span className="text-coral">→</span> {c.toCode}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {c.count}+ direct trains
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-coral shrink-0" />
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
