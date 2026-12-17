import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { isDemo } from "@/lib/providers";
import { GlassNavbar } from "@/components/layout/GlassNavbar";
import { GlassBottomNav } from "@/components/layout/GlassBottomNav";
import { Footer } from "@/components/layout/Footer";
import { FloatingAIAgentWidget } from "@/components/features/ai/FloatingAIAgentWidget";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BRAND_NAME,
  DEVELOPER_NAME,
  SITE_URL,
  getBingVerification,
  getGaMeasurementId,
  getSearchConsoleVerification,
} from "@/lib/seo/config";
import { buildOrganizationAndWebsiteSchemas } from "@/lib/seo/schema";

const gscToken = getSearchConsoleVerification();
const bingToken = getBingVerification();
const gaMeasurementId = getGaMeasurementId();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Live Train Running Status Today | RailTrack India — Indian Railway Enquiry",
    template: "%s",
  },
  description:
    "Check live train running status today, train location, PNR status, trains between stations, live station arrival & departure boards, and railway timetables on RailTrack India.",
  keywords: [
    "Live Train Running Status",
    "Train Running Status Today",
    "Where Is My Train",
    "Live Train Location",
    "Indian Railway Enquiry",
    "PNR Status",
    "Train Between Stations",
    "Train Schedule",
    "Live Station Board",
    "Train Arrival and Departure",
    "Railway AI Assistant",
    "RailTrack India",
  ],
  authors: [{ name: DEVELOPER_NAME }],
  creator: DEVELOPER_NAME,
  publisher: BRAND_NAME,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: "Live Train Running Status Today | RailTrack India",
    description:
      "Check live train running status, actual vs scheduled arrival/departure, trains between stations, and station boards across India.",
    url: SITE_URL,
    type: "website",
    locale: "en_IN",
    alternateLocale: ["hi_IN"],
    siteName: BRAND_NAME,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "RailTrack India — Live Train Running Status & Indian Railway Enquiry",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Live Train Running Status Today | RailTrack India",
    description:
      "Independent Indian Railway enquiry for live train running status, schedules, station boards, and corridor timings.",
    images: ["/opengraph-image"],
  },
  verification: {
    google: gscToken,
    other: bingToken ? { "msvalidate.01": bingToken } : undefined,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#14213D",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const orgAndSiteSchemas = buildOrganizationAndWebsiteSchemas();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased flex flex-col min-h-screen selection:bg-coral selection:text-white">
        {orgAndSiteSchemas.map((schema, idx) => (
          <JsonLd key={idx} data={schema} />
        ))}
        {gaMeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaMeasurementId}', { anonymize_ip: true });`}
            </Script>
          </>
        )}
        <LanguageProvider>
          <GlassNavbar />
          {isDemo() && (
            <div
              role="status"
              className="bg-[#14213d] text-white text-center py-2 px-4 text-xs font-medium"
            >
              Demo mode · Simulated train telemetry enabled via RAILWAY_PROVIDER=mock.{" "}
              <a
                className="underline"
                href="https://enquiry.indianrail.gov.in/mntes/"
                target="_blank"
                rel="noreferrer"
              >
                Check NTES ↗
              </a>
            </div>
          )}
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6">
            {children}
          </main>
          <Footer />
          <GlassBottomNav />
          <FloatingAIAgentWidget />
        </LanguageProvider>
      </body>
    </html>
  );
}
