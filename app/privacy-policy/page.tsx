import React from "react";
import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, DEVELOPER_NAME } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Privacy Policy — RailTrack India",
  description:
    "How RailTrack India protects passenger privacy: no stored PNR records, local-only saved trains, and optional anonymised analytics.",
  alternates: { canonical: absoluteUrl("/privacy-policy") },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy-policy" },
        ])}
      />

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-coral inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          Privacy & Data Handling
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)]">
          Privacy <span className="text-coral">Policy</span>
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Last updated: December 2026 • Maintained by {DEVELOPER_NAME}
        </p>
      </div>

      <GlassCard className="p-6 border border-[var(--border-glass)] space-y-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="font-bold text-base text-[var(--text-primary)]">
            1. PNR & Passenger Information
          </h2>
          <p>
            RailTrack India does not store, log, sell, or index 10-digit PNR numbers or passenger berth records. PNR lookups are forwarded only on demand to authorized endpoints or handed off directly to Indian Railways, and PNR query URLs are blocked from search indexing.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-base text-[var(--text-primary)]">
            2. Local Browser Storage
          </h2>
          <p>
            Saved Favourite trains, recent search shortcuts, theme selection (dark/light), and language preference (English/Hindi) stay strictly inside your browser&apos;s `localStorage` and are never uploaded to any user tracking database.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-base text-[var(--text-primary)]">
            3. Server Logs & Analytics
          </h2>
          <p>
            Server API routes process anonymized train numbers and station codes to fetch live observations cleanly without exposing API credentials. Where Google Analytics 4 is enabled by the site administrator, IP anonymization is requested cleanly to measure aggregate page performance.
          </p>
        </section>
      </GlassCard>
    </div>
  );
}
