import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck, Code2, Train, ExternalLink } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, DEVELOPER_NAME, DEVELOPER_ROLE } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "About Us — Independent Railway Information Platform | RailTrack India",
  description:
    "Learn about RailTrack India, our commitment to zero fabricated train telemetry, and developer & automation engineer Satish Gupta.",
  alternates: { canonical: absoluteUrl("/about") },
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ])}
      />

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-coral">
          About RailTrack India
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Independent Indian Railway <span className="text-coral">Information Platform</span>
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          RailTrack India is built to give daily rail travelers fast, honest, and bilingual (English & Hindi/Hinglish) access to train running status, routes, station boards, and corridor timetables.
        </p>
      </div>

      <GlassCard className="p-6 border border-[var(--border-glass)] space-y-4">
        <h2 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-coral" />
          <span>Core Accuracy Standards</span>
        </h2>
        <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-secondary)] list-disc pl-5">
          <li>Never fabricate live GPS positions, zero-minute delays, or platform numbers when upstream data is unavailable.</li>
          <li>Always separate <strong>observed</strong> live station timings from <strong>expected (ETA)</strong> and <strong>scheduled</strong> timetable data.</li>
          <li>Strictly align every train run with <strong>Asia/Kolkata (IST)</strong> origin dates and overnight rollover rules.</li>
          <li>Protect passenger privacy by refusing to store or index personal PNR numbers.</li>
        </ul>
      </GlassCard>

      <GlassCard className="p-6 border border-coral/25 space-y-3">
        <h2 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
          <Code2 className="w-5 h-5 text-coral" />
          <span>Developer & Engineering Attribution</span>
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          RailTrack India is architected and maintained by{" "}
          <strong className="text-[var(--text-primary)]">{DEVELOPER_NAME}</strong> ({DEVELOPER_ROLE}), focusing on full-stack reliability, real-time API adapter architecture, automated verification, and accessible search experiences for Indian passengers.
        </p>
        <div className="flex flex-wrap gap-4 text-xs font-bold pt-1">
          <Link href="/data-sources" className="text-coral hover:underline">
            Explore Data Sources →
          </Link>
          <Link href="/contact" className="text-coral hover:underline">
            Contact & Feedback →
          </Link>
          <a
            href="https://github.com/Satish1212u/RailTrack-India"
            target="_blank"
            rel="noreferrer"
            className="text-[var(--text-secondary)] hover:text-coral inline-flex items-center gap-1"
          >
            <span>Source Repository</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </GlassCard>

      <GlassCard className="p-5 border border-amber-500/30 bg-amber-500/5 text-xs text-[var(--text-secondary)] flex items-start gap-3">
        <Train className="w-4 h-4 text-coral shrink-0 mt-0.5" />
        <p>
          <strong>Independent Status Notice:</strong> RailTrack India is an independent technology project and is not affiliated with, endorsed by, or connected to Indian Railways, IRCTC, CRIS, or the Ministry of Railways.
        </p>
      </GlassCard>
    </div>
  );
}
