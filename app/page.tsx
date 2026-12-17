import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Building2, Route, ArrowRight, Globe, ShieldCheck } from "lucide-react";
import { HomeDashboardClient } from "@/components/features/pages/HomeDashboardClient";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { buildLanguageAlternates, absoluteUrl } from "@/lib/seo/config";
import { buildFaqSchema, buildWebApplicationSchema, FaqItem } from "@/lib/seo/schema";
import { getIndexableStations, getSitemapCorridors } from "@/lib/seo/programmaticCatalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Live Train Running Status Today | RailTrack India — Indian Railway Enquiry",
  description:
    "Check live train running status today, where is my train live location, delay in minutes, PNR status, trains between stations, live station arrival/departure board and schedules across Indian Railways.",
  keywords: [
    "Live Train Running Status",
    "Train Running Status Today",
    "Where Is My Train",
    "Live Train Location",
    "Indian Railway Enquiry",
    "PNR Status",
    "Train Between Stations",
    "Train Schedule",
    "Live Station Board",
    "Train Arrival and Departure",
    "Railway AI Assistant",
  ],
  alternates: buildLanguageAlternates("/", "/hi"),
  openGraph: {
    title: "Live Train Running Status Today | RailTrack India",
    description:
      "Track Indian Railway trains in real time with verified station observations, delay alerts, station boards, and corridor timetables.",
    url: absoluteUrl("/"),
    type: "website",
    locale: "en_IN",
    alternateLocale: ["hi_IN"],
  },
};

const HOME_FAQS: FaqItem[] = [
  {
    question: "How do I check live train running status today on RailTrack India?",
    answer:
      "Enter a 5-digit train number (such as 12566, 12951, 12002, or 22436) or search by English or Hindi train name above, select Yesterday, Today, or Tomorrow in IST, and view verified last reported station, delay minutes, and upcoming halts.",
  },
  {
    question: "Does RailTrack India show actual observed delays separately from scheduled times?",
    answer:
      "Yes. Observed station arrival and departure reports from live feeds are clearly labeled and separated from expected ETAs and static timetable schedules so passengers never mistake a scheduled time for a live GPS report.",
  },
  {
    question: "How can I check trains between stations or live station arrival and departure?",
    answer:
      "Use the Trains Between Stations enquiry tool or browse dedicated corridor and station pages across 400+ major Indian railway junctions and hundreds of direct city-to-city corridors.",
  },
  {
    question: "Is RailTrack India an official Indian Railways or IRCTC website?",
    answer:
      "No. RailTrack India is an independent railway information platform engineered by Satish Gupta for fast passenger lookups, always linking out to official NTES and IRCTC portals for authoritative booking and travel verification.",
  },
];

export default function HomePage() {
  const topStations = getIndexableStations(12);
  const topCorridors = getSitemapCorridors(12);

  return (
    <>
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India Live Train Enquiry",
          description:
            "Real-time Indian Railway enquiry platform for live train running status, timetables, station arrival/departure boards, and trains between stations.",
          path: "/",
          inLanguage: "en-IN",
        })}
      />
      <JsonLd data={buildFaqSchema(HOME_FAQS)} />

      <HomeDashboardClient />

      {/* Programmatic SEO Internal Linking Hub (Server-Rendered HTML) */}
      <div className="max-w-4xl mx-auto w-full space-y-10 mt-10 pb-6">
        <section aria-labelledby="major-stations-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2
                id="major-stations-heading"
                className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight flex items-center gap-2"
              >
                <Building2 className="w-5 h-5 text-coral" />
                <span>Major Indian Railway Stations & Live Boards</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Browse station directories, connected routes, and live arrival & departure enquiries.
              </p>
            </div>
            <Link
              href="/stations"
              className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1"
            >
              <span>All Stations Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {topStations.map((stn) => (
              <Link key={stn.code} href={`/stations/${stn.code}`}>
                <GlassCard
                  variant="interactive"
                  className="p-3.5 border border-[var(--border-glass)] h-full"
                >
                  <div className="font-extrabold text-sm text-coral">
                    {stn.code}
                  </div>
                  <div className="font-bold text-xs text-[var(--text-primary)] truncate mt-0.5">
                    {stn.name}
                  </div>
                  {stn.state && (
                    <div className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                      {stn.state} • {stn.zone || "IR"}
                    </div>
                  )}
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="popular-routes-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2
                id="popular-routes-heading"
                className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight flex items-center gap-2"
              >
                <Route className="w-5 h-5 text-coral" />
                <span>Popular Trains Between Stations Corridors</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Compare direct express timetables, journey times, and track corridor trains.
              </p>
            </div>
            <Link
              href="/trains-between"
              className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1"
            >
              <span>Browse All Corridors</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {topCorridors.map((c) => (
              <Link key={c.slug} href={`/trains-between/${c.slug}`}>
                <GlassCard
                  variant="interactive"
                  className="p-3.5 border border-[var(--border-glass)] flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-[var(--text-primary)]">
                    {c.fromCode} <span className="text-coral">→</span> {c.toCode} Trains
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {c.count}+ trains
                  </span>
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>

        {/* Localized Hindi / Hinglish SEO Strip & Transparency Box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GlassCard className="p-5 border border-coral/25 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-coral">
              <Globe className="w-4 h-4" />
              <span>हिंदी और हिंग्लिश रेलवे इन्क्वायरी (Hindi Hub)</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              &ldquo;मेरी ट्रेन कहां है&rdquo;, लाइव रनिंग स्टेटस, पीएनआर चेक और बिहार संपर्क क्रांति (12566) जैसी ट्रेनों का टाइमटेबल अब हिंदी में देखें।
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
              <Link href="/hi" className="text-coral hover:underline">
                हिंदी होमपेज →
              </Link>
              <Link href="/hi/live-train-status" className="text-coral hover:underline">
                लाइव ट्रेन स्टेटस →
              </Link>
              <Link href="/hi/pnr-status" className="text-coral hover:underline">
                पीएनआर स्टेटस →
              </Link>
            </div>
          </GlassCard>

          <GlassCard className="p-5 border border-[var(--border-glass)] space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Independent Data Integrity</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              RailTrack India is built independently by Satish Gupta and never fabricates delays, locations, or PNR records. Learn how live observations differ from static timetables.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
              <Link href="/data-sources" className="text-coral hover:underline">
                Data Sources →
              </Link>
              <Link href="/about" className="text-coral hover:underline">
                About RailTrack India →
              </Link>
            </div>
          </GlassCard>
        </div>

        <SeoFaqSection
          title="Indian Railway Enquiry — Frequently Asked Questions"
          subtitle="Accurate guidance on live train running status, IST journey dates, station boards, and official NTES verification."
          faqs={HOME_FAQS}
        />
      </div>
    </>
  );
}
