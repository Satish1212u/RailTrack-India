import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { PnrEnquiryClient } from "@/components/features/pages/PnrEnquiryClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { buildLanguageAlternates, absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  FaqItem,
} from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "PNR Status Check Online — Indian Railway PNR Enquiry | RailTrack India",
  description:
    "Check 10-digit Indian Railway PNR status through authorized passenger reservation lookup or direct official Indian Railways PNR handoff without exposing passenger data.",
  keywords: [
    "PNR Status",
    "IRCTC PNR Status Check",
    "Indian Railway PNR Enquiry",
    "CNF RAC WL Status",
    "10 Digit PNR Number",
  ],
  alternates: buildLanguageAlternates("/pnr", "/hi/pnr-status"),
  openGraph: {
    title: "PNR Status Check Online | RailTrack India",
    description:
      "Privacy-first 10-digit Indian Railway PNR enquiry and official Indian Railways portal handoff.",
    url: absoluteUrl("/pnr"),
    type: "website",
    locale: "en_IN",
    alternateLocale: ["hi_IN"],
  },
};

const PNR_FAQS: FaqItem[] = [
  {
    question: "What do CNF, RAC, WL, RLWL, and PQWL mean in Indian Railway PNR status?",
    answer:
      "CNF confirms a reserved berth/seat, RAC provides a shared sitting berth that upgrades upon cancellations, WL indicates General Waitlist, RLWL applies to Remote Location intermediate stations, and PQWL covers Pooled Quota segments.",
  },
  {
    question: "Does RailTrack India store or index my PNR number or passenger details?",
    answer:
      "Never. PNR queries are never written to browser storage, URLs are blocked from search indexing, and no passenger PNR records are stored or exposed publicly.",
  },
  {
    question: "When is the final reservation chart prepared by Indian Railways?",
    answer:
      "First reservation charts are normally prepared around 4 hours before train departure (or the previous evening for early-morning trains), followed by a final current-chart update roughly 30 minutes prior to departure.",
  },
];

export default function PnrPage() {
  return (
    <>
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India PNR Enquiry",
          description:
            "Privacy-preserving 10-digit Indian Railways PNR status lookup and official Indian Railways handoff.",
          path: "/pnr",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "PNR Status Check", path: "/pnr" },
        ])}
      />
      <JsonLd data={buildFaqSchema(PNR_FAQS)} />

      <div className="text-center mb-2">
        <Link
          href="/hi/pnr-status"
          className="text-xs font-bold text-coral hover:underline"
        >
          पीएनआर स्टेटस और नियम हिंदी में पढ़ें →
        </Link>
      </div>

      <PnrEnquiryClient />

      <div className="max-w-3xl mx-auto mt-10 border-t border-[var(--border-glass)] pt-8 space-y-6">
        <SeoFaqSection
          title="Indian Railway PNR Status Guide & FAQs"
          subtitle="Understand chart preparation timings, waitlist priorities, and passenger privacy protection."
          faqs={PNR_FAQS}
        />
      </div>
    </>
  );
}
