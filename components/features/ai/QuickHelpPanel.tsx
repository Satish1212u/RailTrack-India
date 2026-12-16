"use client";

import React, { useState } from "react";
import {
  Compass,
  Train,
  Clock,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { RAILWAY_KNOWLEDGE_BASE, FAQEntry } from "@/lib/ai/railwayKnowledgeBase";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface QuickHelpPanelProps {
  onSelectAction: (query: string) => void;
  className?: string;
}

export function QuickHelpPanel({ onSelectAction, className = "" }: QuickHelpPanelProps) {
  const { t, language } = useLanguage();
  const [selectedFaq, setSelectedFaq] = useState<FAQEntry | null>(null);

  const quickShortcuts = [
    {
      id: "status",
      title: t("quickhelp.status"),
      desc: t("quickhelp.statusDesc"),
      icon: Train,
      color: "text-coral-500 bg-coral-500/10 border-coral-500/30",
      query: language === "hi" ? "ट्रेन 12566 का लाइव स्टेटस चेक करें" : "Check running status of train 12566",
    },
    {
      id: "info",
      title: t("quickhelp.info"),
      desc: t("quickhelp.infoDesc"),
      icon: Compass,
      color: "text-amber-500 bg-amber-500/10 border-amber-500/30",
      query: language === "hi" ? "ट्रेन 12951 तेजस राजधानी की जानकारी दें" : "Tell me about train 12951 Tejas Rajdhani",
    },
    {
      id: "delay",
      title: t("quickhelp.delay"),
      desc: t("quickhelp.delayDesc"),
      icon: Clock,
      color: "text-rose-500 bg-rose-500/10 border-rose-500/30",
      query: language === "hi" ? "ट्रेन की 3 घंटे देरी पर 100% रिफंड व टीडीआर नियम समझाइए" : "Explain train delay rules and full TDR refund policy",
    },
    {
      id: "journey",
      title: t("quickhelp.journey"),
      desc: t("quickhelp.journeyDesc"),
      icon: ShieldAlert,
      color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
      query: language === "hi" ? "रेलवे यात्रा बोर्डिंग, सामान और समय पर सहायता करें" : "Help me with my railway journey boarding and timings",
    },
    {
      id: "faqs",
      title: t("quickhelp.faqs"),
      desc: t("quickhelp.faqsDesc"),
      icon: HelpCircle,
      color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/30",
      query: language === "hi" ? "आरक्षण चार्ट कब तैयार होता है?" : "When is the reservation chart prepared?",
    },
  ];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Quick Action Buttons */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-coral-500" />
            {t("quickhelp.title")}
          </h4>
          <span className="text-[10px] text-gray-700 font-bold bg-gray-100 px-2 py-0.5 rounded-full border border-gray-300">
            {language === "hi" ? "रीयल-टाइम एक्शन" : "Real-time actions"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {quickShortcuts.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                onClick={() => onSelectAction(action.query)}
                className="w-full text-left p-3 rounded-xl bg-white hover:bg-coral-50/40 border border-gray-200 hover:border-coral-400 transition-all shadow-sm hover:shadow group flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 ${action.color}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-gray-900 group-hover:text-coral-600 transition-colors">
                      {action.title}
                    </div>
                    <div className="text-[11px] text-gray-700 font-medium truncate max-w-[210px] sm:max-w-xs mt-0.5">
                      {action.desc}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-coral-500 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Railway Knowledge Base Topics */}
      <div className="pt-3 border-t border-gray-200">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 flex items-center gap-1.5 mb-2.5">
          <BookOpen className="w-3.5 h-3.5 text-amber-500" />
          {t("quickhelp.rulesTitle")}
        </h4>

        <div className="space-y-2">
          {RAILWAY_KNOWLEDGE_BASE.map((faq) => (
            <div
              key={faq.id}
              className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden"
            >
              <button
                onClick={() =>
                  setSelectedFaq(selectedFaq?.id === faq.id ? null : faq)
                }
                className="w-full text-left p-3 flex items-center justify-between text-xs font-bold text-gray-900 hover:text-coral-600 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-coral-500 shrink-0" />
                  <span className="text-gray-900">{faq.title}</span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    selectedFaq?.id === faq.id ? "rotate-90 text-coral-600" : ""
                  }`}
                />
              </button>

              {selectedFaq?.id === faq.id && (
                <div className="p-3.5 border-t border-gray-200 bg-gray-50 text-xs text-gray-900 space-y-2.5">
                  <p className="text-xs text-gray-900 font-medium leading-relaxed">
                    {faq.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-gray-800 font-medium list-disc list-inside">
                    {faq.details.slice(0, 2).map((d, i) => (
                      <li key={i}>{d.replace(/\*\*/g, "")}</li>
                    ))}
                  </ul>
                  <button
                    onClick={() =>
                      onSelectAction(language === "hi" ? `विस्तार से समझाएं: ${faq.title}` : `Explain in detail: ${faq.title}`)
                    }
                    className="text-xs font-bold text-coral-600 hover:text-coral-700 flex items-center gap-1.5 pt-1.5"
                  >
                    {language === "hi" ? "एआई एजेंट से पूछें" : "Ask AI Agent about this"} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
