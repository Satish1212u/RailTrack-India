import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { PnrEnquiryClient } from "@/components/features/pages/PnrEnquiryClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoFaqSection } from "@/components/seo/SeoFaqSection";
import { absoluteUrl } from "@/lib/seo/config";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  FaqItem,
} from "@/lib/seo/schema";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "पीएनआर स्टेटस चेक ऑनलाइन (PNR Status Hindi) | RailTrack India",
  description:
    "10 अंकों का पीएनआर स्टेटस (PNR Status Check) जांचें और जानें CNF, RAC, WL, RLWL, PQWL तथा रिजर्वेशन चार्ट बनने का समय हिंदी में।",
  keywords: [
    "पीएनआर स्टेटस चेक",
    "PNR Status Hindi",
    "IRCTC PNR Check",
    "टिकट कन्फर्म हुआ या नहीं",
  ],
  alternates: {
    canonical: absoluteUrl("/hi/pnr-status"),
    languages: {
      "en-IN": absoluteUrl("/pnr"),
      "hi-IN": absoluteUrl("/hi/pnr-status"),
      "x-default": absoluteUrl("/pnr"),
    },
  },
  openGraph: {
    title: "पीएनआर स्टेटस चेक (हिंदी) | RailTrack India",
    description:
      "10-अंकीय PNR स्टेटस जांचने और RAC/WL नियम समझने की विश्वसनीय गाइड।",
    url: absoluteUrl("/hi/pnr-status"),
    type: "website",
    locale: "hi_IN",
    alternateLocale: ["en_IN"],
  },
};

const HI_PNR_FAQS: FaqItem[] = [
  {
    question: "PNR स्टेटस में CNF, RAC और WL का क्या मतलब होता है?",
    answer:
      "CNF का अर्थ कन्फर्म सीट/बर्थ है, RAC में साझा सीट मिलती है जो कैंसिलेशन पर फुल बर्थ में बदलती है, और WL (Waitlist) का अर्थ प्रतीक्षा सूची है।",
  },
  {
    question: "क्या RailTrack India मेरे PNR या यात्री की जानकारी सेव करता है?",
    answer:
      "नहीं। कोई भी व्यक्तिगत PNR जानकारी ब्राउज़र या सर्च इंडेक्स में सेव या पब्लिश नहीं की जाती है।",
  },
];

export default function HindiPnrPage() {
  return (
    <div lang="hi" className="space-y-8">
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "हिंदी हब", path: "/hi" },
          { name: "पीएनआर स्टेटस", path: "/hi/pnr-status" },
        ])}
      />
      <JsonLd data={buildFaqSchema(HI_PNR_FAQS)} />

      <div className="max-w-3xl mx-auto text-center space-y-2 pt-2">
        <p className="text-xs text-[var(--text-secondary)]">
          नीचे अपना 10-अंकीय पीएनआर नंबर दर्ज करें या सीधे आधिकारिक भारतीय रेलवे पोर्टल पर जांचें।{" "}
          <Link href="/pnr" className="font-bold text-coral hover:underline">
            English PNR Page →
          </Link>
        </p>
      </div>

      <PnrEnquiryClient />

      <div className="max-w-3xl mx-auto border-t border-[var(--border-glass)] pt-8">
        <SeoFaqSection
          title="पीएनआर स्टेटस और चार्ट से जुड़े प्रश्न"
          faqs={HI_PNR_FAQS}
        />
      </div>
    </div>
  );
}
