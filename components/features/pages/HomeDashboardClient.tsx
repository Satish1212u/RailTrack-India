"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Radio,
  Sparkles,
  Train,
  Ticket,
  Building2,
  Route,
} from "lucide-react";
import { TrainSearchPanel } from "@/components/features/TrainSearchPanel";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const FEATURED_NUMBERS = ["12566", "12951", "12002", "22436", "15565", "12301"];

export function HomeDashboardClient() {
  const { t, language } = useLanguage();
  const featuredTrains = FEATURED_NUMBERS.map((n) => VERIFIED_SCHEDULES[n]).filter(Boolean);

  return (
    <div className="w-full flex flex-col gap-8 py-2 md:py-5">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Radio className="w-3.5 h-3.5 text-coral animate-pulse" />
          <span>{t("brand.badge")}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-[var(--text-primary)] leading-[1.15]">
          {t("hero.title1")} <span className="text-coral">{t("hero.title2")}</span>
        </h1>

        <p className="text-sm sm:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
          {t("hero.subtitle")}
        </p>
      </section>

      {/* Primary Train Search Panel */}
      <section className="w-full max-w-4xl mx-auto space-y-5">
        <TrainSearchPanel />

        {/* Quick Utility Links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link href="/between-stations">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2.5 text-xs font-bold">
              <Route className="w-4 h-4 text-coral shrink-0" />
              <span>{t("nav.betweenStations")}</span>
            </GlassCard>
          </Link>
          <Link href="/station">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2.5 text-xs font-bold">
              <Building2 className="w-4 h-4 text-coral shrink-0" />
              <span>{t("nav.stationBoard")}</span>
            </GlassCard>
          </Link>
          <Link href="/pnr">
            <GlassCard variant="interactive" className="p-3.5 flex items-center gap-2.5 text-xs font-bold">
              <Ticket className="w-4 h-4 text-coral shrink-0" />
              <span>{t("nav.pnr")}</span>
            </GlassCard>
          </Link>
          <a
            href="https://enquiry.indianrail.gov.in/mntes/"
            target="_blank"
            rel="noreferrer"
          >
            <GlassCard variant="interactive" className="p-3.5 flex items-center justify-between gap-2 text-xs font-bold">
              <span>Official NTES</span>
              <ArrowRight className="w-3.5 h-3.5 text-coral shrink-0" />
            </GlassCard>
          </a>
        </div>

        {/* AI Personal Railway Agent Callout Card */}
        <GlassCard className="p-5 md:p-6 border border-coral/30 bg-navy text-ivory shadow-xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-coral flex items-center justify-center text-white shrink-0 shadow-coral-glow">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {t("ai.banner.title")}
                </h3>
                <p className="text-xs text-ivory/80 mt-1 max-w-xl leading-relaxed">
                  {t("ai.banner.desc")}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Link href="/agent?q=Check%20running%20status%20of%20train%2012566">
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-coral/30 text-ivory border border-white/15 transition-all inline-flex items-center gap-1 font-mono">
                      <span>12566 Bihar Sampark Kranti</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </span>
                  </Link>
                  <Link href="/agent?q=Where%20is%20train%2012951%20right%20now?">
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-coral/30 text-ivory border border-white/15 transition-all inline-flex items-center gap-1 font-mono">
                      <span>12951 Tejas Rajdhani</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </span>
                  </Link>
                  <Link href="/agent?q=Explain%20the%203-hour%20train%20delay%20refund%20rule">
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-coral/30 text-ivory border border-white/15 transition-all inline-flex items-center gap-1">
                      <span>
                        {language === "hi"
                          ? "3 घंटे देरी रिफंड नियम"
                          : "3-Hour Delay Refund Rule"}
                      </span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>

            <Link href="/agent" className="shrink-0 w-full sm:w-auto">
              <GlassButton variant="primary" size="md" className="w-full sm:w-auto gap-2 text-xs">
                {t("ai.banner.btn")}
                <ArrowRight className="w-3.5 h-3.5" />
              </GlassButton>
            </Link>
          </div>
        </GlassCard>
      </section>

      {/* Popular Express Trains Section */}
      <section className="space-y-5 max-w-4xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">
              {t("home.popularTitle")}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {t("home.popularSubtitle")}
            </p>
          </div>
          <Link
            href="/between-stations"
            className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>{t("home.searchAll")}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {featuredTrains.map((train) => (
            <GlassCard
              key={train.trainNumber}
              variant="interactive"
              className="p-5 border border-[var(--border-glass)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-lg text-coral">
                      {train.trainNumber}
                    </span>
                    <span className="font-bold text-base text-[var(--text-primary)] truncate">
                      {train.trainName}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 flex-wrap">
                    <span>
                      {train.source.name} ({train.source.code})
                    </span>
                    <ArrowRight className="w-3 h-3 text-coral shrink-0" />
                    <span>
                      {train.destination.name} ({train.destination.code})
                    </span>
                  </div>
                </div>
                <Train className="w-4 h-4 text-coral shrink-0 mt-1" />
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border-glass)] flex items-center justify-between text-xs">
                <Link
                  href={`/train/${train.trainNumber}`}
                  className="font-semibold text-[var(--text-secondary)] hover:text-coral"
                >
                  {t("status.schedule")}
                </Link>
                <Link
                  href={`/train-status?train=${train.trainNumber}`}
                  className="font-bold text-coral hover:underline inline-flex items-center gap-1"
                >
                  <span>{t("home.trackStatus")}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>
    </div>
  );
}
