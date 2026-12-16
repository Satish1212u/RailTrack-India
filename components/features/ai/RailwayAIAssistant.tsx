"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Send,
  Trash2,
  Bot,
  User,
  Loader2,
  RefreshCw,
  HelpCircle,
  Train,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { AgentMessage } from "@/lib/ai/types";
import { AgentTrainStatusCard } from "./AgentTrainStatusCard";
import { AgentRouteCard } from "./AgentRouteCard";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const STORAGE_KEY = "railtrack_ai_chat_history";

const INITIAL_MESSAGE_EN: AgentMessage = {
  id: "welcome-msg",
  role: "assistant",
  timestamp: new Date().toISOString(),
  intent: "GREETING",
  content: `Hello! I am **RailTrack AI**, your personal Indian Railway journey agent.\n\nAsk me anything about:\n- **Live Train Status & Delay** (e.g. *"Where is train 12566?"* or *"Is 12951 on time?"*)\n- **Next Station & ETAs** (e.g. *"Next station for 12002?"*)\n- **Train Route Timetables** (e.g. *"Route for 15565"*)\n- **Railway Rules & FAQs** (Tatkal timings, chart preparation, 3-hour delay refund TDR)\n\nSelect a prompt below or type your train question!`,
  suggestedQuestions: [
    "Check running status of train 12566",
    "Where is train 12951 right now?",
    "When is the reservation chart prepared?",
    "Explain 3-hour train delay refund rules",
  ],
};

const INITIAL_MESSAGE_HI: AgentMessage = {
  id: "welcome-msg-hi",
  role: "assistant",
  timestamp: new Date().toISOString(),
  intent: "GREETING",
  content: `नमस्ते! मैं **रेलट्रैक एआई** (RailTrack AI) हूँ, आपका निजी भारतीय रेलवे यात्रा सहायक।\n\nआप मुझसे बेझिझक पूछ सकते हैं:\n- **लाइव ट्रेन स्टेटस व देरी** (उदा. *"12566 कहाँ है?"* या *"12951 कितनी लेट है?"*)\n- **अगला स्टेशन व ईटीए** (उदा. *"12002 का अगला स्टेशन कौन सा है?"*)\n- **रूट समय सारणी** (उदा. *"15565 का रूट क्या है?"*)\n- **रेलवे नियम और सवाल** (तत्काल बुकिंग समय, आरक्षण चार्ट बनने का समय, 3 घंटे देरी पर पूरा रिफंड)\n\nनीचे दिए गए सुझाव चुनें या अपनी ट्रेन का सवाल टाइप करें!`,
  suggestedQuestions: [
    "ट्रेन 12566 का रनिंग स्टेटस देखें",
    "ट्रेन 12951 अभी कहाँ है?",
    "आरक्षण चार्ट कब तैयार होता है?",
    "3 घंटे की ट्रेन देरी रिफंड नियम समझाइए",
  ],
};

interface RailwayAIAssistantProps {
  initialQuery?: string;
  contextTrainNumber?: string;
  onOpenQuickHelp?: () => void;
  className?: string;
}

export function RailwayAIAssistant({
  initialQuery,
  contextTrainNumber,
  onOpenQuickHelp,
  className = "",
}: RailwayAIAssistantProps) {
  const { t, language } = useLanguage();
  const initialWelcome = language === "hi" ? INITIAL_MESSAGE_HI : INITIAL_MESSAGE_EN;
  const [messages, setMessages] = useState<AgentMessage[]>([initialWelcome]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [thinkingStep, setThinkingStep] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load chat history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {
      // Fallback to initial message
    }
  }, []);

  // Update initial message if language changes and only initial message is present
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id.startsWith("welcome-msg")) {
        return [language === "hi" ? INITIAL_MESSAGE_HI : INITIAL_MESSAGE_EN];
      }
      return prev;
    });
  }, [language]);

  // Save chat history to localStorage on update
  useEffect(() => {
    try {
      if (messages.length > 1) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-25)));
      }
    } catch {}
  }, [messages]);

  // Scroll to bottom on message update
  useEffect(() => {
    const area = messagesEndRef.current?.parentElement;
    if(area) area.scrollTop=area.scrollHeight;
  }, [messages, isLoading]);

  // Trigger initial query if passed as prop
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      handleSendMessage(initialQuery.trim());
    }
  }, [initialQuery]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    setInput("");
    setError(null);

    const userMessage: AgentMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    // Multi-step thinking animation in appropriate language
    const step1 = language === "hi" ? "प्रश्न की मंशा समझ रहे हैं..." : "Detecting query intent...";
    const step2 = language === "hi" ? "रेलवे एपीआई व लाइव टेलीमेट्री से परामर्श ले रहे हैं..." : "Consulting Railway API & Live Telemetry...";
    const step3 = language === "hi" ? "सत्यापित रेलवे मार्गदर्शन तैयार कर रहे हैं..." : "Synthesizing verified railway guidance...";

    setThinkingStep(step1);
    const stepTimer1 = setTimeout(() => {
      setThinkingStep(step2);
    }, 450);

    const stepTimer2 = setTimeout(() => {
      setThinkingStep(step3);
    }, 1100);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          language,
          context: {
            currentTrainNumber: contextTrainNumber,
          },
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error || (language === "hi" ? "रेलवे इंटेलिजेंस एजेंट से संपर्क नहीं हो सका।" : "Failed to reach railway intelligence agent."));
      }

      setMessages((prev) => [...prev, json.data]);
    } catch (err: any) {
      console.error("AI Agent query failed:", err);
      setError(err.message || (language === "hi" ? "एआई एजेंट से कनेक्ट करने में समस्या हुई।" : "An error occurred while connecting to the AI agent."));
      const errorMessage: AgentMessage = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content: language === "hi"
          ? `*“${query}”* के लिए जानकारी प्राप्त करते समय एक अप्रत्याशित समस्या आई। कृपया अपना कनेक्शन जांचें या पुनः प्रयास करें।`
          : `I encountered an unexpected issue while retrieving information for *"${query}"*. Please verify your connection or try again.`,
        timestamp: new Date().toISOString(),
        suggestedQuestions: language === "hi"
          ? [
              "ट्रेन 12566 का रनिंग स्टेटस देखें",
              "ट्रेन 12951 अभी कहाँ है?",
              "आरक्षण चार्ट कब तैयार होता है?",
            ]
          : [
              "Check running status of train 12566",
              "Where is train 12951 right now?",
              "When is the reservation chart prepared?",
            ],
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setThinkingStep("");
    }
  };

  const handleClearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMessages([language === "hi" ? INITIAL_MESSAGE_HI : INITIAL_MESSAGE_EN]);
    setError(null);
  };

  const formatMessageText = (text: string) => {
    return text.split("\n\n").map((paragraph, pIdx) => {
      if (paragraph.startsWith("### ")) {
        return (
          <h4
            key={pIdx}
            className="text-sm font-black text-gray-900 mt-2 mb-1 flex items-center gap-1.5"
          >
            {paragraph.replace("### ", "")}
          </h4>
        );
      }

      if (paragraph.startsWith("> ")) {
        return (
          <blockquote
            key={pIdx}
            className="border-l-4 border-coral-500 pl-3 py-1 my-2 bg-coral-50/70 rounded-r-lg text-gray-900 font-semibold"
          >
            {paragraph.replace(/^> \s*/gm, "")}
          </blockquote>
        );
      }

      if (paragraph.startsWith("- ")) {
        const items = paragraph.split("\n- ");
        return (
          <ul key={pIdx} className="space-y-1 my-1.5 text-xs text-gray-900 font-medium">
            {items.map((item, iIdx) => {
              const cleanItem = item.replace(/^- /, "");
              return (
                <li key={iIdx} className="flex items-start gap-1.5 text-gray-900">
                  <span className="text-coral-600 font-black shrink-0">•</span>
                  <span
                    dangerouslySetInnerHTML={{
                      __html: cleanItem
                        .replace(/\*\*(.*?)\*\*/g, '<strong class="font-black text-black">$1</strong>')
                        .replace(/\*(.*?)\*/g, '<em class="italic text-gray-900">$1</em>')
                        .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-gray-200 text-black font-mono font-bold text-[11px]">$1</code>'),
                    }}
                  />
                </li>
              );
            })}
          </ul>
        );
      }

      return (
        <p
          key={pIdx}
          className="text-xs text-gray-900 font-medium leading-relaxed my-1"
          dangerouslySetInnerHTML={{
            __html: paragraph
              .replace(/\*\*(.*?)\*\*/g, '<strong class="font-black text-black">$1</strong>')
              .replace(/\*(.*?)\*/g, '<em class="italic text-gray-900">$1</em>')
              .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-gray-200 text-black font-mono font-bold text-[11px]">$1</code>'),
          }}
        />
      );
    });
  };

  return (
    <GlassCard
      className={`flex flex-col h-full border border-gray-300 shadow-2xl rounded-2xl overflow-hidden bg-white/95 text-gray-900 ${className}`}
    >
      {/* Header Bar */}
      <div className="p-3.5 sm:p-4 border-b border-gray-200 bg-gray-900 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-coral flex items-center justify-center text-white font-bold shadow-md">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-xs sm:text-sm text-white">
                RailTrack AI
              </h3>
              <GlassBadge variant="coral" className="text-[9px] py-0 px-1.5 font-mono">
                {t("agent.taskBadge")}
              </GlassBadge>
            </div>
            <p className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>{t("agent.verifiedHeader")}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenQuickHelp && (
            <button
              onClick={onOpenQuickHelp}
              title="Quick Help Shortcuts"
              className="p-1.5 rounded-lg text-white/70 hover:text-coral-400 hover:bg-white/10 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={handleClearHistory}
            title={t("agent.clearChat")}
            className="p-1.5 rounded-lg text-white/70 hover:text-rose-400 hover:bg-white/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/80 scrollbar-thin scrollbar-thumb-gray-300">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex gap-3 items-start ${isUser ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Avatar */}
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-semibold shadow-sm ${
                  isUser
                    ? "bg-navy-900 text-white border border-navy-800"
                    : "bg-coral-500/15 border border-coral-500/30 text-coral-600"
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-[85%] sm:max-w-[75%] space-y-2`}>
                <div
                  className={`p-4 rounded-2xl text-xs ${
                    isUser
                      ? "bg-coral-500 text-white rounded-tr-none font-bold shadow-md shadow-coral-500/20"
                      : "bg-white border border-gray-200 text-gray-900 rounded-tl-none shadow-md"
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  ) : (
                    <div className="text-gray-900">{formatMessageText(msg.content)}</div>
                  )}

                  {/* Attached Live Train Card */}
                  {msg.structuredData?.trainStatus && (
                    <AgentTrainStatusCard status={msg.structuredData.trainStatus} />
                  )}

                  {msg.structuredData?.trainRoute && (
                    <AgentRouteCard route={msg.structuredData.trainRoute} />
                  )}

                  {msg.structuredData?.betweenTrains &&
                    msg.structuredData.betweenTrains.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-gray-200 pt-2.5">
                        {msg.structuredData.betweenTrains.map((bt) => (
                          <a
                            key={bt.trainNumber}
                            href={`/train-status?train=${encodeURIComponent(bt.trainNumber)}`}
                            className="flex items-center justify-between text-[11px] px-2.5 py-2 rounded-lg bg-gray-50 hover:bg-coral-50 border border-gray-200 text-gray-900 font-bold"
                          >
                            <span>
                              {bt.trainNumber} · {bt.trainName}
                            </span>
                            <span className="text-coral-600 font-mono">
                              {bt.fromDepartureTime} → {bt.toArrivalTime}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}

                  {/* Attached Quick Action Buttons */}
                  {msg.structuredData?.actions && msg.structuredData.actions.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 pt-2.5 border-t border-gray-200">
                      {msg.structuredData.actions.map((act, i) => (
                        <button
                          key={i}
                          onClick={() => handleSendMessage(act.query)}
                          className="text-[11px] px-3 py-1.5 rounded-lg bg-coral-50 hover:bg-coral-100 border border-coral-200 text-coral-700 font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                          <span>{act.label}</span>
                          <ArrowRight className="w-3 h-3 text-coral-600" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Suggested Follow-up chips */}
                {!isUser && msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.suggestedQuestions.map((sq, i) => (
                      <button
                        key={i}
                        onClick={() => handleSendMessage(sq)}
                        className="text-[11px] px-3 py-1.5 rounded-full bg-white hover:bg-coral-50 border border-gray-300 hover:border-coral-400 text-gray-900 font-semibold transition-all text-left flex items-center gap-1.5 shadow-sm hover:shadow"
                      >
                        <Sparkles className="w-3 h-3 text-coral-500 shrink-0" />
                        <span>{sq}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Thinking Indicator */}
        {isLoading && (
          <div className="flex gap-3 items-start">
            <div className="w-7 h-7 rounded-lg bg-coral-500/15 border border-coral-500/30 text-coral-600 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <div className="p-3 rounded-2xl rounded-tl-none bg-white border border-gray-200 text-xs text-gray-900 shadow-sm flex items-center gap-2.5">
              <Loader2 className="w-3.5 h-3.5 text-coral-500 animate-spin" />
              <span className="font-mono text-[11px] text-gray-900 font-bold animate-pulse">
                {thinkingStep || (language === "hi" ? "सोच रहे हैं..." : "Thinking...")}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="p-3 border-t border-gray-200 bg-white shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("agent.placeholder")}
              disabled={isLoading}
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-coral-500 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 font-medium placeholder-gray-500 outline-none transition-all pr-10 focus:ring-1 focus:ring-coral-500/20 shadow-inner"
            />
          </div>

          <GlassButton
            type="submit"
            variant="primary"
            disabled={!input.trim() || isLoading}
            className="p-2.5 rounded-xl shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </GlassButton>
        </form>
      </div>
    </GlassCard>
  );
}
