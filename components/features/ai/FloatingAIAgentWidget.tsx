"use client";

import React, { useState } from "react";
import { Sparkles, X, Bot, HelpCircle, MessageSquare } from "lucide-react";
import { RailwayAIAssistant } from "./RailwayAIAssistant";
import { QuickHelpPanel } from "./QuickHelpPanel";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export function FloatingAIAgentWidget() {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "help">("chat");
  const [queuedQuery, setQueuedQuery] = useState<string | undefined>();

  const handleSelectQuickAction = (query: string) => {
    setQueuedQuery(query);
    setActiveTab("chat");
  };

  return (
    <div className="fixed hidden lg:block bottom-5 right-5 z-50">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-2.5 px-4 py-3 rounded-full bg-coral text-white font-bold shadow-xl hover:bg-coral-600 hover:scale-105 active:scale-95 transition-all duration-300 border border-white/20 cursor-pointer"
        >
          <div className="relative">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <span className="text-xs font-bold tracking-tight pr-1">
            {t("hero.btn.ai")}
          </span>
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-navy" />
        </button>
      )}

      {/* Floating Assistant Modal / Card */}
      {isOpen && (
        <div className="w-[92vw] sm:w-[420px] max-h-[85vh] flex flex-col rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-navy-950/20 overflow-hidden text-gray-900 animate-in fade-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-navy border-b border-navy-700 text-white shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-coral flex items-center justify-center text-white shadow-md">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white leading-none">
                  RailTrack Personal Agent
                </h4>
                <p className="text-[10px] text-white/60 mt-0.5">
                  Live Railway Intelligence
                </p>
              </div>
            </div>

            {/* Tab switchers + Close */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActiveTab("chat")}
                className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === "chat"
                    ? "bg-coral-500/30 text-coral-300 border border-coral-500/40"
                    : "text-white/60 hover:text-white"
                }`}
                title="Chat with Agent"
              >
                <MessageSquare className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setActiveTab("help")}
                className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeTab === "help"
                    ? "bg-coral-500/30 text-coral-300 border border-coral-500/40"
                    : "text-white/60 hover:text-white"
                }`}
                title="Quick Help Shortcuts"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden bg-white text-gray-900">
            {activeTab === "chat" ? (
              <RailwayAIAssistant
                initialQuery={queuedQuery}
                onOpenQuickHelp={() => setActiveTab("help")}
                className="h-[520px] rounded-none border-none shadow-none"
              />
            ) : (
              <div className="p-4 overflow-y-auto max-h-[520px] bg-white text-gray-900">
                <QuickHelpPanel onSelectAction={handleSelectQuickAction} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
