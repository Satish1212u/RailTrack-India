import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Activity, ArrowRight } from "lucide-react";
import { TrainSearchPanel } from "@/components/features/TrainSearchPanel";
import { GlassCard } from "@/components/ui/GlassCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebApplicationSchema,
  FaqItem,
} from "@/lib/seo/schema";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "लाइव ट्रेन रनिंग स्टेटस आज (Live Train Status in Hindi) | RailTrack India",
  description:
    "आज अपनी ट्रेन की लाइव लोकेशन, वास्तविक देरी (Delay Minutes), पिछला व अगला स्टेशन और टाइमटेबल हिंदी में जांचें। Bihar Sampark Kranti 12566, Rajdhani, Shatabdi और Vande Bharat ट्रैकिंग।",
  keywords: [
    "लाइव ट्रेन रनिंग स्टेटस आज",
    "ट्रेन कहां है अभी",
    "12566 abhi kaha hai",
    "Bihar Sampark Kranti kitni late hai",
  ],
  alternates: {
    canonical: absoluteUrl("/hi/live-train-status"),
    languages: {
      "en-IN": absoluteUrl("/train-status"),
      "hi-IN": absoluteUrl("/hi/live-train-status"),
      "x-default": absoluteUrl("/train-status"),
    },
  },
  openGraph: {
    title: "लाइव ट्रेन रनिंग स्टेटस आज | RailTrack India",
    description:
      "ट्रेन की लाइव लोकेशन, वास्तविक देरी और अगला स्टेशन तुरंत हिंदी और हिंग्लिश में देखें।",
    url: absoluteUrl("/hi/live-train-status"),
    type: "website",
    locale: "hi_IN",
    alternateLocale: ["en_IN"],
  },
};

const HI_LIVE_FAQS: FaqItem[] = [
  {
    question: "ओवरनाइट (रात की) ट्रेन के लिए सही यात्रा तारीख कैसे चुनें?",
    answer:
      "ट्रेन जिस तारीख को अपने शुरुआती स्टेशन से चलती है उसे Origin Date कहते हैं। RailTrack India पर आप कल, आज, परसों के साथ-साथ Origin या Boarding Date दोनों में से सही विकल्प चुन सकते हैं।",
  },
  {
    question: "लाइव स्टेशन रिपोर्ट कितने समय में अपडेट होती है?",
    answer:
      "सक्रिय टैब पर स्टेटस हर 45 सेकंड में रिफ्रेश होता है और हर रिपोर्ट के साथ उसका सटीक समय (IST) तथा डेटा स्रोत दिखाया जाता है।",
  },
];

export default function HindiLiveTrainStatusPage() {
  const trains = Object.values(VERIFIED_SCHEDULES).slice(0, 8);

  return (
    <div lang="hi" className="w-full space-y-8 py-4">
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India लाइव ट्रेन स्टेटस (हिंदी)",
          description:
            "हिंदी व हिंग्लिश में लाइव ट्रेन लोकेशन और देरी जांचने का टूल।",
          path: "/hi/live-train-status",
          inLanguage: "hi-IN",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "हिंदी हब", path: "/hi" },
          { name: "लाइव ट्रेन रनिंग स्टेटस", path: "/hi/live-train-status" },
        ])}
      />
      <JsonLd data={buildFaqSchema(HI_LIVE_FAQS)} />

      <div className="max-w-3xl mx-auto text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Activity className="w-3.5 h-3.5" />
          <span>LIVE TRAIN RUNNING STATUS IN HINDI</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)]">
          लाइव ट्रेन <span className="text-coral">रनिंग स्टेटस</span> आज
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          नीचे ट्रेन नंबर या नाम (हिंदी या अंग्रेजी में) सर्च करें और आज की वास्तविक स्थिति देखें।{" "}
          <Link href="/train-status" className="font-bold text-coral hover:underline">
            English Live Tracker →
          </Link>
        </p>
      </div>

      <div className="max-w-3xl mx-auto">
        <TrainSearchPanel />
      </div>

      <section className="max-w-4xl mx-auto space-y-4">
        <h2 className="text-xl font-black text-[var(--text-primary)]">
          लोकप्रिय ट्रेनें — तुरंत लाइव स्थिति देखें
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {trains.map((tr) => (
            <Link key={tr.trainNumber} href={`/train-status?train=${tr.trainNumber}`}>
              <GlassCard variant="interactive" className="p-4 border border-[var(--border-glass)] space-y-1 h-full">
                <div className="flex items-center justify-between text-xs font-extrabold text-coral">
                  <span>{tr.trainNumber}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <div className="font-bold text-xs text-[var(--text-primary)] line-clamp-1">
                  {tr.trainName}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {tr.source.code} → {tr.destination.code}
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      </section>

      <div className="max-w-4xl mx-auto">
        <SeoFaqSection
          title="लाइव ट्रेन लोकेशन से जुड़े सामान्य प्रश्न"
          faqs={HI_LIVE_FAQS}
        />
      </div>
    </div>
  );
}
