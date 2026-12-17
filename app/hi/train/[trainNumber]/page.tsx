import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Train, Activity, ArrowRight } from "lucide-react";
import { CatalogRailwayProvider } from "@/lib/providers/catalogProvider";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { JourneyTimeline } from "@/components/features/JourneyTimeline";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildTrainTripSchema,
  FaqItem,
} from "@/lib/seo/schema";
import {
  formatCorridorSlug,
  getVerifiedTrainNumbers,
} from "@/lib/seo/programmaticCatalog";

export const revalidate = 3600;

interface HindiTrainPageProps {
  params: Promise<{
    trainNumber: string;
  }>;
}

export async function generateStaticParams() {
  return getVerifiedTrainNumbers().map((trainNumber) => ({ trainNumber }));
}

export async function generateMetadata({
  params,
}: HindiTrainPageProps): Promise<Metadata> {
  const { trainNumber } = await params;
  const verified = VERIFIED_SCHEDULES[trainNumber];
  if (!verified) {
    return {
      title: `ट्रेन ${trainNumber} जानकारी — RailTrack India`,
      robots: { index: false, follow: true },
    };
  }

  const title = `${trainNumber} ${verified.trainName} रूट, टाइमटेबल और लाइव स्टेटस (हिंदी) | RailTrack India`;
  const description = `${trainNumber} ${verified.trainName} (${verified.source.name} से ${verified.destination.name}) का पूरा टाइमटेबल, ${verified.stops.length} स्टेशन, चलने के दिन (${verified.operatingDays.join(", ")}) और लाइव रनिंग स्टेटस देखें।`;

  return {
    title,
    description,
    keywords: [
      `${trainNumber} लाइव स्टेटस`,
      `${trainNumber} टाइमटेबल`,
      ...verified.hindiAliases,
    ],
    alternates: {
      canonical: absoluteUrl(`/hi/train/${trainNumber}`),
      languages: {
        "en-IN": absoluteUrl(`/train/${trainNumber}`),
        "hi-IN": absoluteUrl(`/hi/train/${trainNumber}`),
        "x-default": absoluteUrl(`/train/${trainNumber}`),
      },
    },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/hi/train/${trainNumber}`),
      type: "website",
      locale: "hi_IN",
      alternateLocale: ["en_IN"],
    },
  };
}

export default async function HindiTrainDetailsPage({
  params,
}: HindiTrainPageProps) {
  const { trainNumber } = await params;
  if (!/^\d{5}$/.test(trainNumber)) notFound();

  const verified = VERIFIED_SCHEDULES[trainNumber];
  if (!verified) notFound();

  const routeData = await new CatalogRailwayProvider().getTrainRoute(trainNumber);
  const firstStop = routeData.stops[0];
  const lastStop = routeData.stops[routeData.stops.length - 1];
  const corridorSlug = formatCorridorSlug(
    routeData.source.code,
    routeData.destination.code
  );

  const faqs: FaqItem[] = [
    {
      question: `ट्रेन ${routeData.trainNumber} ${routeData.trainName} कहां से कहां तक चलती है?`,
      answer: `यह ट्रेन ${routeData.source.name} (${routeData.source.code}) से ${firstStop?.scheduledDeparture || "--:--"} बजे प्रस्थान करके ${routeData.totalDistanceKm} किमी की दूरी तय करते हुए ${routeData.destination.name} (${routeData.destination.code}) पर ${lastStop?.scheduledArrival || "--:--"} बजे पहुंचती है।`,
    },
    {
      question: `${routeData.trainNumber} अभी कहां है यह लाइव कैसे जांचें?`,
      answer: `ऊपर 'लाइव रनिंग स्टेटस देखें' बटन पर क्लिक करें ताकि आप RailRadar लाइव रिपोर्ट से वर्तमान स्टेशन, वास्तविक देरी और अगला पड़ाव देख सकें।`,
    },
  ];

  return (
    <div lang="hi" className="w-full space-y-8 py-4">
      <JsonLd data={buildTrainTripSchema(routeData, `/hi/train/${trainNumber}`)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "हिंदी हब", path: "/hi" },
          { name: `${trainNumber} ${routeData.trainName}`, path: `/hi/train/${trainNumber}` },
        ])}
      />
      <JsonLd data={buildFaqSchema(faqs)} />

      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
              <Train className="w-3.5 h-3.5" />
              <span>हिंदी ट्रेन रूट व टाइमटेबल</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)]">
              <span className="text-coral">{routeData.trainNumber}</span>{" "}
              {routeData.trainName} — टाइमटेबल और लाइव स्टेटस
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {routeData.source.name} ({routeData.source.code}) → {routeData.destination.name} (
              {routeData.destination.code}) • {routeData.stops.length} स्टॉप • {routeData.totalDistanceKm} किमी • चलने के दिन: {routeData.operatingDays.join(", ")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/train/${routeData.trainNumber}`}
              className="px-3 py-2 rounded-xl glass-panel text-xs font-bold text-[var(--text-secondary)] hover:text-coral"
            >
              View in English
            </Link>
            <Link href={`/train-status?train=${routeData.trainNumber}`}>
              <GlassButton variant="primary" size="md">
                <Activity className="w-4 h-4 mr-1.5" />
                लाइव रनिंग स्टेटस देखें
              </GlassButton>
            </Link>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--border-glass)] flex flex-wrap gap-4 text-xs font-bold">
          <Link href={`/trains-between/${corridorSlug}`} className="text-coral hover:underline inline-flex items-center gap-1">
            <span>{routeData.source.code} से {routeData.destination.code} की अन्य ट्रेनें</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link href={`/stations/${routeData.source.code}`} className="text-[var(--text-secondary)] hover:text-coral">
            {routeData.source.name} ({routeData.source.code}) स्टेशन
          </Link>
          <Link href={`/stations/${routeData.destination.code}`} className="text-[var(--text-secondary)] hover:text-coral">
            {routeData.destination.name} ({routeData.destination.code}) स्टेशन
          </Link>
        </div>
      </GlassCard>

      <section className="space-y-4">
        <h2 className="text-xl font-black text-[var(--text-primary)]">
          सभी स्टेशनों का टाइमटेबल ({routeData.stops.length} पड़ाव)
        </h2>
        <GlassCard variant="elevated" className="p-4 md:p-6 border border-[var(--border-glass)]">
          <JourneyTimeline stops={routeData.stops} />
        </GlassCard>
      </section>

      <SeoFaqSection
        title={`${routeData.trainNumber} ट्रेन से जुड़े सामान्य प्रश्न`}
        faqs={faqs}
      />
    </div>
  );
}
