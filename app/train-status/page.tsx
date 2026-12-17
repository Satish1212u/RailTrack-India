import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Activity } from "lucide-react";
import { TrainStatusClient } from "@/components/features/pages/TrainStatusClient";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { buildLanguageAlternates, absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  FaqItem,
} from "@/lib/seo/schema";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Live Train Running Status Today — Spot Your Train Location | RailTrack India",
  description:
    "Check live train running status today in India with real-time station position, delay in minutes, platform details, expected arrival time (ETA), and full route map.",
  keywords: [
    "Live Train Running Status",
    "Train Running Status Today",
    "Where Is My Train",
    "Live Train Location",
    "NTES Live Train Status",
    "Train Delay Check",
  ],
  alternates: buildLanguageAlternates("/train-status", "/hi/live-train-status"),
  openGraph: {
    title: "Live Train Running Status Today | RailTrack India",
    description:
      "Spot live train location, reported station delays, next scheduled halt, and segment ETAs across Indian Railways.",
    url: absoluteUrl("/train-status"),
    type: "website",
    locale: "en_IN",
    alternateLocale: ["hi_IN"],
  },
};

const TRACKING_FAQS: FaqItem[] = [
  {
    question: "What is the difference between Origin Date and Boarding Date when tracking a train?",
    answer:
      "Indian Railways live status APIs key each journey by the date the train departs its originating terminal (Origin Date in IST). For overnight or multi-day trains, you can toggle Origin Date vs Boarding Date on RailTrack India so the correct running rake is tracked.",
  },
  {
    question: "How often does Live Train Running Status update?",
    answer:
      "While your browser tab is active, RailTrack India automatically refreshes every 45 seconds using server-verified station reports and clearly displays the exact observation timestamp and freshness status (LIVE, CACHED, or TIMETABLE).",
  },
  {
    question: "Why does a train sometimes show timetable data instead of live delay?",
    answer:
      "If upstream live providers hit quota limits, haven't started reporting a future journey, or credentials are unavailable, RailTrack India strictly shows scheduled timetable data and links to NTES instead of fabricating zero-minute delays.",
  },
];

export default function TrainStatusPage() {
  const popularTrains = Object.values(VERIFIED_SCHEDULES).slice(0, 8);

  return (
    <>
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India Live Train Status Tracker",
          description:
            "Real-time train running status checker displaying observed station positions, delays, expected arrival times, and interactive corridor maps.",
          path: "/train-status",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Live Train Running Status", path: "/train-status" },
        ])}
      />
      <JsonLd data={buildFaqSchema(TRACKING_FAQS)} />

      <div className="space-y-2 mb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight flex items-center gap-2">
          <Activity className="w-6 h-6 text-coral shrink-0" />
          <span>
            Live Train Running <span className="text-coral">Status</span>
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Spot your train live location today with verified station timestamps, origin vs boarding IST date support, and interactive corridor timelines.{" "}
          <Link href="/hi/live-train-status" className="font-bold text-coral hover:underline">
            हिंदी में देखें →
          </Link>
        </p>
      </div>

      <TrainStatusClient />

      <div className="mt-12 space-y-8 border-t border-[var(--border-glass)] pt-8">
        <section className="space-y-4">
          <h2 className="text-xl font-black text-[var(--text-primary)]">
            Popular Express Trains Running Status & Timetables
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {popularTrains.map((tr) => (
              <Link key={tr.trainNumber} href={`/train/${tr.trainNumber}`}>
                <GlassCard
                  variant="interactive"
                  className="p-4 border border-[var(--border-glass)] space-y-1.5 h-full"
                >
                  <div className="flex items-center justify-between text-xs font-extrabold text-coral">
                    <span>{tr.trainNumber}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                  <div className="font-bold text-xs text-[var(--text-primary)] line-clamp-1">
                    {tr.trainName}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {tr.source.code} → {tr.destination.code} • {tr.stops.length} halts
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>

        <SeoFaqSection
          title="Live Train Status & Delay Enquiry FAQs"
          faqs={TRACKING_FAQS}
        />
      </div>
    </>
  );
}
