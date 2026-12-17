import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Database, CheckCircle2, Clock } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, DEVELOPER_NAME, DEVELOPER_ROLE } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Data Sources & Freshness Methodology | RailTrack India",
  description:
    "Explore how RailTrack India verifies railway schedules, separates observed live station events from predicted ETAs, and enforces Asia/Kolkata IST journey dates.",
  alternates: { canonical: absoluteUrl("/data-sources") },
};

export default function DataSourcesPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Data Sources", path: "/data-sources" },
        ])}
      />

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-coral inline-flex items-center gap-1.5">
          <Database className="w-3.5 h-3.5" />
          Methodology & Provenance
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)]">
          Data Sources & <span className="text-coral">Accuracy Architecture</span>
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Engineered by {DEVELOPER_NAME} ({DEVELOPER_ROLE}) with strict Zod schema validation and zero fabricated railway states.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
        <GlassCard className="p-5 border border-[var(--border-glass)] space-y-2">
          <h2 className="font-black text-base text-[var(--text-primary)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>1. Live Running Observations</span>
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Real-time running status, station arrival/departure provenance (`observed` vs `predicted`), actual delays in minutes, and station boards are retrieved server-side from authorized live railway providers (RailRadar API primary adapter, RailEngine failover) without ever leaking API credentials to browsers.
          </p>
        </GlassCard>

        <GlassCard className="p-5 border border-[var(--border-glass)] space-y-2">
          <h2 className="font-black text-base text-[var(--text-primary)] flex items-center gap-2">
            <Database className="w-4 h-4 text-coral" />
            <span>2. Comprehensive CC0 Directory</span>
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Static directory lookup spans 5,142 Indian Railway trains and 8,994 railway stations derived from open CC0 railway catalogs alongside verified multi-stop schedules for major Express, Rajdhani, Shatabdi, Duronto, and Vande Bharat routes.
          </p>
        </GlassCard>

        <GlassCard className="p-5 border border-[var(--border-glass)] space-y-2">
          <h2 className="font-black text-base text-[var(--text-primary)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-coral" />
            <span>3. Asia/Kolkata (IST) Date Engine</span>
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Overnight departures and multi-day long-distance runs reconcile passenger boarding date back to the train&apos;s true originating date in `Asia/Kolkata` (`IST`), preventing cross-run data mixing.
          </p>
        </GlassCard>

        <GlassCard className="p-5 border border-[var(--border-glass)] space-y-2">
          <h2 className="font-black text-base text-[var(--text-primary)]">
            4. Honest Thin-Page & Fallback Policy
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Only verified multi-stop trains and well-connected stations with geographic coordinates and schedules are marked indexable. Sparse or unavailable live queries show transparent warnings and direct links to official NTES rather than synthetic defaults.
          </p>
        </GlassCard>
      </div>

      <div className="flex flex-wrap gap-4 text-xs font-bold pt-2">
        <Link href="/train-status" className="text-coral hover:underline">
          Open Live Train Status →
        </Link>
        <Link href="/stations" className="text-coral hover:underline">
          Browse Stations Directory →
        </Link>
        <Link href="/about" className="text-coral hover:underline">
          About RailTrack India →
        </Link>
      </div>
    </div>
  );
}
