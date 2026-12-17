import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, OFFICIAL_IRCTC_PNR_URL, OFFICIAL_NTES_URL } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Disclaimer & Non-Affiliation Notice — RailTrack India",
  description:
    "Important disclaimer: RailTrack India is an independent railway enquiry tool and is not affiliated with Indian Railways, IRCTC, CRIS, or the Government of India.",
  alternates: { canonical: absoluteUrl("/disclaimer") },
};

export default function DisclaimerPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Disclaimer", path: "/disclaimer" },
        ])}
      />

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-coral inline-flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" />
          Important Notice
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)]">
          Platform <span className="text-coral">Disclaimer</span>
        </h1>
      </div>

      <GlassCard className="p-6 border border-amber-500/35 bg-amber-500/5 space-y-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
        <p>
          <strong className="text-[var(--text-primary)]">
            No Government or IRCTC Affiliation:
          </strong>{" "}
          RailTrack India is an independent web application created by Satish Gupta for railway schedule discovery and live running status lookup. It is NOT an official app or portal of the Ministry of Railways, Indian Railways, Centre for Railway Information Systems (CRIS), National Train Enquiry System (NTES), or IRCTC.
        </p>

        <p>
          <strong className="text-[var(--text-primary)]">
            Distinction Between Live, Predicted & Timetable Data:
          </strong>{" "}
          Wherever live observations are available from authorized providers, RailTrack India marks them with source and freshness timestamps (`LIVE` or `CACHED`). When live observations are unavailable or a train has not started, scheduled timetable baselines (`TIMETABLE`) are shown transparently without inventing artificial delays.
        </p>

        <div className="pt-2 flex flex-wrap gap-4 text-xs font-bold">
          <a
            href={OFFICIAL_NTES_URL}
            target="_blank"
            rel="noreferrer"
            className="text-coral underline"
          >
            Official NTES Live Enquiry ↗
          </a>
          <a
            href={OFFICIAL_IRCTC_PNR_URL}
            target="_blank"
            rel="noreferrer"
            className="text-coral underline"
          >
            Official Indian Railways PNR ↗
          </a>
          <Link href="/data-sources" className="text-[var(--text-primary)] underline">
            View Data Sources →
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
