"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Compass,
  Train,
  Clock,
  ShieldCheck,
  HelpCircle,
  BookOpen,
  ArrowRight,
  Zap,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { RailwayAIAssistant } from "@/components/features/ai/RailwayAIAssistant";
import { QuickHelpPanel } from "@/components/features/ai/QuickHelpPanel";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export default function AIAgentPage() {
  const { t } = useLanguage();
  const [selectedQuery, setSelectedQuery] = useState<string | undefined>();

  React.useEffect(()=>{setSelectedQuery(new URLSearchParams(window.location.search).get("q") || undefined)},[]);
  const handleSelectQuery = (query: string) => {
    setSelectedQuery(query);
  };

  return (
    <div className="w-full flex flex-col gap-6 py-2">
      {/* Background ambient lighting */}
      <div className="absolute top-20 left-1/4 w-1/2 h-96 bg-coral-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-40 right-1/4 w-1/2 h-96 bg-blue-600/5 rounded-full blur-3xl pointer-events-none" />

      {/* Page Title & Mission */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <GlassBadge variant="coral" className="gap-1.5 font-mono text-[10px]">
            <Sparkles className="w-3.5 h-3.5 text-white" />
            {t("agent.taskBadge")}
          </GlassBadge>
          <span className="text-xs text-[var(--text-muted)] font-mono">
            {t("agent.tagline")}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
          {t("agent.title")}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
          {t("agent.subtitle")}
        </p>
      </div>

      {/* 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Quick Help, Cheat Sheet, and FAQs (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <GlassCard className="p-4 border border-[var(--border-glass)] bg-white text-gray-900 shadow-xl rounded-2xl">
            <QuickHelpPanel onSelectAction={handleSelectQuery} />
          </GlassCard>

          {/* Quick Cheat Sheet */}
          <GlassCard className="p-4 border border-[var(--border-glass)] bg-white text-gray-900 shadow-xl space-y-3 rounded-2xl">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-gray-900">
              <Zap className="w-3.5 h-3.5 text-coral-500" />
              {t("agent.cheatSheetTitle")}
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-coral-50/60 border border-coral-200/80 shadow-sm">
                <span className="font-extrabold text-coral-700 block mb-1 text-xs">
                  {t("agent.cheat3HrTitle")}
                </span>
                <span className="text-gray-800 text-[11px] font-medium leading-relaxed block">
                  {t("agent.cheat3HrDesc")}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 shadow-sm">
                <span className="font-extrabold text-amber-800 block mb-1 text-xs">
                  {t("agent.cheatChartTitle")}
                </span>
                <span className="text-gray-800 text-[11px] font-medium leading-relaxed block">
                  {t("agent.cheatChartDesc")}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 shadow-sm">
                <span className="font-extrabold text-emerald-800 block mb-1 text-xs">
                  {t("agent.cheatTatkalTitle")}
                </span>
                <span className="text-gray-800 text-[11px] font-medium leading-relaxed block">
                  {t("agent.cheatTatkalDesc")}
                </span>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Interactive AI Assistant (8 cols) */}
        <div className="order-first lg:order-last lg:col-span-8 min-w-0">
          <RailwayAIAssistant
            initialQuery={selectedQuery}
            className="h-[680px]"
          />
        </div>
      </div>
    </div>
  );
}
