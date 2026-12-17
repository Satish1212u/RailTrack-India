import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Terms of Service — RailTrack India",
  description:
    "Terms governing passenger informational lookups, API rate fairness, and official NTES cross-verification on RailTrack India.",
  alternates: { canonical: absoluteUrl("/terms") },
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Terms of Service", path: "/terms" },
        ])}
      />

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-coral inline-flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          Terms of Use
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)]">
          Terms of <span className="text-coral">Service</span>
        </h1>
      </div>

      <GlassCard className="p-6 border border-[var(--border-glass)] space-y-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="font-bold text-base text-[var(--text-primary)]">
            1. Informational Nature of Schedules & Live Reports
          </h2>
          <p>
            Railway timings, platform numbers, diversions, and delays can change unexpectedly at station control level. RailTrack India surfaces upstream reports transparently and advises passengers to cross-verify critical boarding decisions on official NTES (`enquiry.indianrail.gov.in`) before arriving at a station.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-base text-[var(--text-primary)]">
            2. Fair Usage & Automated Scraping Restrictions
          </h2>
          <p>
            Upstream live railway APIs enforce strict rate limits. High-volume automated scraping of `/api/*` endpoints is prohibited to preserve service availability for everyday passengers.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-base text-[var(--text-primary)]">
            3. Intellectual Property & Open Catalog Data
          </h2>
          <p>
            The RailTrack India interface and codebase are maintained by Satish Gupta. Underlying open Indian Railways directory datasets are attributed cleanly on the{" "}
            <Link href="/data-sources" className="text-coral font-bold underline">
              Data Sources page
            </Link>
            .
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
