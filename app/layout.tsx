import { isDemo } from "@/lib/providers";
export const dynamic = "force-dynamic";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { GlassNavbar } from "@/components/layout/GlassNavbar";
import { GlassBottomNav } from "@/components/layout/GlassBottomNav";
import { Footer } from "@/components/layout/Footer";
import { FloatingAIAgentWidget } from "@/components/features/ai/FloatingAIAgentWidget";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";

export const metadata: Metadata = {
  title: "RailTrack India — Track your train. Know your journey.",
  description:
    "Real-time Indian Railways tracking platform. Check live train running status, station boards, routes, timetable schedules, delays, and ETA.",
  keywords: [
    "Indian Railways",
    "Train Tracking",
    "Live Train Status",
    "RailTrack India",
    "Train Delay",
    "Station Live Board",
    "IRCTC",
  ],
  authors: [{ name: "RailTrack India Engineering" }],
  openGraph: {
    title: "RailTrack India — Track your train. Know your journey.",
    description:
      "Real-time Indian Railways live status, delays, routes, ETA and station boards in one place.",
    type: "website",
    locale: "en_IN",
    siteName: "RailTrack India",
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
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased flex flex-col min-h-screen selection:bg-coral selection:text-white">
        <LanguageProvider>
          <GlassNavbar />
          {isDemo() && <div role="status" className="bg-[#14213d] text-white text-center py-2 px-4 text-xs font-medium">Demo mode · Simulated train telemetry enabled via RAILWAY_PROVIDER=mock. <a className="underline" href="https://enquiry.indianrail.gov.in/mntes/" target="_blank" rel="noreferrer">Check NTES ↗</a></div>}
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
