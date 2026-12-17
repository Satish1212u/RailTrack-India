import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Mail, Code2, ExternalLink, AlertCircle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, DEVELOPER_NAME, DEVELOPER_ROLE } from "@/lib/seo/config";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Contact Us — Corrections & Engineering Support | RailTrack India",
  description:
    "Contact RailTrack India and developer Satish Gupta to report timetable corrections, station code issues, or technical feedback.",
  alternates: { canonical: absoluteUrl("/contact") },
};

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contact Us", path: "/contact" },
        ])}
      />

      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-coral">
          Contact & Support
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Contact <span className="text-coral">RailTrack India</span>
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Report schedule updates, missing station halts, or software bugs directly to engineering.
        </p>
      </div>

      <GlassCard className="p-6 border border-[var(--border-glass)] space-y-4">
        <div className="flex items-start gap-3">
          <Code2 className="w-5 h-5 text-coral shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
            <p className="font-bold text-[var(--text-primary)]">
              Maintainer: {DEVELOPER_NAME} ({DEVELOPER_ROLE})
            </p>
            <p>
              For technical issues, timetable corrections, or API feedback, open an issue in the public repository or reach out directly by email.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
          <a
            href="mailto:satishgupta6796@gmail.com?subject=RailTrack%20India%20Feedback"
            className="p-4 rounded-xl glass-panel hover:border-coral/40 flex items-center gap-3 font-bold text-[var(--text-primary)]"
          >
            <Mail className="w-4 h-4 text-coral shrink-0" />
            <span>satishgupta6796@gmail.com</span>
          </a>
          <a
            href="https://github.com/Satish1212u/RailTrack-India/issues"
            target="_blank"
            rel="noreferrer"
            className="p-4 rounded-xl glass-panel hover:border-coral/40 flex items-center justify-between font-bold text-[var(--text-primary)]"
          >
            <span>GitHub Issues & Bug Reports</span>
            <ExternalLink className="w-4 h-4 text-coral shrink-0" />
          </a>
        </div>
      </GlassCard>

      <GlassCard className="p-5 border border-[var(--border-glass)] space-y-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
          <AlertCircle className="w-4 h-4 text-coral" />
          <span>Ticket Refunds, Medical Aid or Official Railway Complaints</span>
        </div>
        <p>
          RailTrack India cannot modify IRCTC bookings, issue TDR refunds, or intervene in onboard services. For official passenger assistance, dial RailMadad <strong>139</strong> or visit{" "}
          <a
            href="https://railmadad.indianrailways.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="text-coral font-bold underline"
          >
            RailMadad Official Portal ↗
          </a>
          .
        </p>
        <div className="pt-1">
          <Link href="/disclaimer" className="text-coral font-bold hover:underline">
            Read Non-Affiliation Disclaimer →
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
