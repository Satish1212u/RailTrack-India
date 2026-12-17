import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Train, Radio, Ticket, Route, Building2, ArrowRight, Sparkles } from "lucide-react";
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
  title: "मेरी ट्रेन कहां है — लाइव ट्रेन रनिंग स्टेटस और भारतीय रेल इन्क्वायरी | RailTrack India",
  description:
    "आज की लाइव ट्रेन रनिंग स्टेटस (Live Train Running Status in Hindi), पीएनआर स्टेटस चेक, दो स्टेशनों के बीच ट्रेन, स्टेशन लाइव बोर्ड और पूरा टाइमटेबल RailTrack India पर देखें।",
  keywords: [
    "मेरी ट्रेन कहां है",
    "लाइव ट्रेन रनिंग स्टेटस",
    "ट्रेन कहां पहुंची है",
    "पीएनआर स्टेटस चेक",
    "भारतीय रेल टाइमटेबल",
    "Where Is My Train Hindi",
  ],
  alternates: {
    canonical: absoluteUrl("/hi"),
    languages: {
      "en-IN": absoluteUrl("/"),
      "hi-IN": absoluteUrl("/hi"),
      "x-default": absoluteUrl("/"),
    },
  },
  openGraph: {
    title: "लाइव ट्रेन रनिंग स्टेटस हिंदी में | RailTrack India",
    description:
      "भारतीय रेल की लाइव लोकेशन, देरी (Delay), पीएनआर जानकारी और स्टेशनों के बीच की ट्रेनें हिंदी में जांचें।",
    url: absoluteUrl("/hi"),
    type: "website",
    locale: "hi_IN",
    alternateLocale: ["en_IN"],
  },
};

const HI_HOME_FAQS: FaqItem[] = [
  {
    question: "मैं हिंदी में अपनी ट्रेन की लाइव लोकेशन कैसे चेक करूं?",
    answer:
      "ऊपर दिए गए सर्च बॉक्स में 5 अंकों का ट्रेन नंबर (जैसे 12566 या 12951) या ट्रेन का नाम हिंदी/अंग्रेजी में ('बिहार संपर्क क्रांति') लिखें और आज, कल या परसों की तारीख चुनें।",
  },
  {
    question: "क्या RailTrack India पर दिखाया जाने वाला टाइमटेबल और लाइव स्टेटस अलग होता है?",
    answer:
      "हां। लाइव API से मिली वास्तविक स्टेशन रिपोर्ट (LIVE) और निर्धारित टाइमटेबल (TIMETABLE) को अलग-अलग दिखाया जाता है ताकि यात्रियों को कभी गलत या अनुमानित देरी न दिखे।",
  },
  {
    question: "क्या मैं हिंग्लिश में भी ट्रेन की जानकारी पूछ सकता हूं?",
    answer:
      "हां, हमारे AI असिस्टेंट पेज (/agent) पर आप '12566 abhi kaha hai?', 'Kanpur kab pahuchegi?' या 'Delhi se Darbhanga jane wali train batao' जैसे सवाल पूछ सकते हैं।",
  },
];

export default function HindiHomePage() {
  const featured = Object.values(VERIFIED_SCHEDULES).slice(0, 6);

  return (
    <div lang="hi" className="w-full space-y-8 py-4">
      <JsonLd
        data={buildWebApplicationSchema({
          name: "RailTrack India हिंदी रेलवे इन्क्वायरी",
          description:
            "लाइव ट्रेन रनिंग स्टेटस, ट्रेन टाइमटेबल, पीएनआर स्टेटस और स्टेशन बोर्ड जांचने का स्वतंत्र भारतीय रेलवे पोर्टल।",
          path: "/hi",
          inLanguage: "hi-IN",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home (English)", path: "/" },
          { name: "हिंदी रेलवे इन्क्वायरी", path: "/hi" },
        ])}
      />
      <JsonLd data={buildFaqSchema(HI_HOME_FAQS)} />

      <section className="text-center max-w-4xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>भारतीय रेल लाइव इन्क्वायरी (हिंदी हब)</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--text-primary)] leading-tight">
          मेरी ट्रेन अभी <span className="text-coral">कहां है?</span>
        </h1>

        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
          भारतीय रेलवे की लाइव ट्रेन रनिंग स्टेटस, वास्तविक देरी, अगला स्टेशन, पीएनआर स्टेटस और पूरा रूट टाइमटेबल एक जगह देखें।{" "}
          <Link href="/" className="font-bold text-coral hover:underline">
            Switch to English Hub →
          </Link>
        </p>
      </section>

      <section className="max-w-4xl mx-auto space-y-5">
        <TrainSearchPanel />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold">
          <Link href="/hi/live-train-status">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2">
              <Train className="w-4 h-4 text-coral shrink-0" />
              <span>लाइव ट्रेन स्टेटस</span>
            </GlassCard>
          </Link>
          <Link href="/hi/pnr-status">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2">
              <Ticket className="w-4 h-4 text-coral shrink-0" />
              <span>पीएनआर स्टेटस चेक</span>
            </GlassCard>
          </Link>
          <Link href="/between-stations">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2">
              <Route className="w-4 h-4 text-coral shrink-0" />
              <span>दो स्टेशनों की ट्रेनें</span>
            </GlassCard>
          </Link>
          <Link href="/station">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-coral shrink-0" />
              <span>स्टेशन लाइव बोर्ड</span>
            </GlassCard>
          </Link>
        </div>

        <GlassCard className="p-5 bg-navy text-ivory border border-coral/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-coral text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-bold text-base text-white">
                हिंग्लिश रेलवे AI असिस्टेंट से पूछें
              </h2>
              <p className="text-xs text-ivory/80">
                उदाहरण: &ldquo;12566 abhi kaha hai?&rdquo;, &ldquo;बिहार संपर्क क्रांति कितनी लेट है?&rdquo; या &ldquo;Kanpur kab pahuchegi?&rdquo;
              </p>
            </div>
          </div>
          <Link
            href="/agent?q=12566%20abhi%20kaha%20hai%3F"
            className="px-4 py-2 rounded-xl bg-coral text-white text-xs font-bold shrink-0 inline-flex items-center gap-1"
          >
            <span>AI असिस्टेंट खोलें</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </GlassCard>
      </section>

      <section className="max-w-4xl mx-auto space-y-4">
        <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)]">
          प्रमुख एक्सप्रेस ट्रेनों का लाइव स्टेटस और टाइमटेबल
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {featured.map((tr) => (
            <GlassCard key={tr.trainNumber} variant="interactive" className="p-4 border border-[var(--border-glass)] space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-extrabold text-base text-coral">
                    {tr.trainNumber} — {tr.trainName}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {tr.source.name} ({tr.source.code}) → {tr.destination.name} ({tr.destination.code})
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--border-glass)] font-bold">
                <Link href={`/hi/train/${tr.trainNumber}`} className="text-[var(--text-secondary)] hover:text-coral">
                  हिंदी रूट व टाइमटेबल
                </Link>
                <Link href={`/train-status?train=${tr.trainNumber}`} className="text-coral hover:underline">
                  लाइव लोकेशन देखें →
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      <div className="max-w-4xl mx-auto">
        <SeoFaqSection
          title="भारतीय रेलवे हिंदी इन्क्वायरी — अक्सर पूछे जाने वाले प्रश्न"
          faqs={HI_HOME_FAQS}
        />
      </div>
    </div>
  );
}
