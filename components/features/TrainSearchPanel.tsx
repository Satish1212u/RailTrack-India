"use client";

import React, { useState, useEffect, useRef, useId } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Train,
  Calendar,
  ArrowRight,
  Clock,
  Sparkles,
  Loader2,
  AlertCircle,
  Bookmark,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { GlassButton } from "../ui/GlassButton";
import { GlassInput } from "../ui/GlassInput";
import { TrainSearchResult } from "@/types/railway";
import { useRecentSearches } from "@/lib/hooks/useRecentSearches";
import { useFavourites } from "@/lib/hooks/useFavourites";
import { useTrainLookup } from "@/lib/hooks/useTrainLookup";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { getISTDateOffset, getISTTodayDate } from "@/lib/time/ist";

const POPULAR_TRAINS = [
  { number: "12566", name: "Bihar Sampark Kranti", route: "NDLS → DBG" },
  { number: "12951", name: "Mumbai Tejas Rajdhani", route: "MMCT → NDLS" },
  { number: "12002", name: "Bhopal Shatabdi", route: "NDLS → RKMP" },
  { number: "22436", name: "Vande Bharat Exp", route: "NDLS → BSB" },
  { number: "15565", name: "Vaishali Express", route: "LLP → NDLS" },
];

export const TrainSearchPanel: React.FC<{ initialDate?: string }> = ({
  initialDate,
}) => {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [query, setQuery] = useState("");
  const [journeyDate, setJourneyDate] = useState(() => {
    return initialDate || getISTTodayDate();
  });
  const [suggestions, setSuggestions] = useState<TrainSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchSeqRef = useRef(0);
  const listboxId = useId();
  const { recents, addRecent, clearRecents } = useRecentSearches();
  const { favourites } = useFavourites();

  const todayIST = getISTTodayDate();
  const yesterdayIST = getISTDateOffset(-1);
  const tomorrowIST = getISTDateOffset(1);

  const {
    lookupData,
    isLoading: isLookingUp,
    error: lookupError,
    clearLookup,
  } = useTrainLookup(query);

  const isFiveDigitNumber = /^\d{5}$/.test(query.trim());

  // Debounced search for autocomplete (partial numbers, train names, Hindi/Hinglish aliases, station codes)
  useEffect(() => {
    const trimmed = query.trim();
    setActiveIndex(-1);
    setSuggestions([]);
    setShowDropdown(false);

    if (!trimmed || trimmed.length < 2 || isFiveDigitNumber) {
      ++searchSeqRef.current;
      setIsSearching(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/trains/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        if (controller.signal.aborted || seq !== searchSeqRef.current) return;
        if (json.success && Array.isArray(json.data)) {
          setSuggestions(json.data);
          setShowDropdown(json.data.length > 0);
        } else {
          setSuggestions([]);
          setShowDropdown(false);
        }
      } catch {
        if (!controller.signal.aborted && seq === searchSeqRef.current) {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted && seq === searchSeqRef.current) {
          setIsSearching(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isFiveDigitNumber]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectTrain = (train: TrainSearchResult) => {
    addRecent({
      query: train.trainNumber,
      type: "train",
      title: `${train.trainNumber} - ${train.trainName}`,
      subtitle: `${train.source.code} → ${train.destination.code}`,
    });
    setShowDropdown(false);
    router.push(
      `/train-status?train=${encodeURIComponent(train.trainNumber)}&date=${encodeURIComponent(journeyDate)}`
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setShowDropdown(false);
      return;
    }
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelectTrain(suggestions[activeIndex]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTrain = query.trim();
    if (!cleanTrain) return;

    if (!isFiveDigitNumber) {
      if (suggestions.length >= 1 && showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
        handleSelectTrain(suggestions[activeIndex]);
        return;
      }
      if (suggestions.length === 1 && showDropdown) {
        handleSelectTrain(suggestions[0]);
        return;
      }
      router.push(
        `/search?q=${encodeURIComponent(cleanTrain)}&date=${encodeURIComponent(journeyDate)}`
      );
      return;
    }

    addRecent({
      query: cleanTrain,
      type: "train",
      title: lookupData ? `${cleanTrain} - ${lookupData.trainName}` : `Train ${cleanTrain}`,
    });
    router.push(
      `/train-status?train=${encodeURIComponent(cleanTrain)}&date=${encodeURIComponent(journeyDate)}`
    );
  };

  return (
    <div className="w-full relative" ref={dropdownRef}>
      <GlassCard
        variant="elevated"
        className="overflow-visible z-20 p-4 md:p-7 border border-[var(--border-glass)]"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            {/* Train Search Input & Auto Detection */}
            <div className="md:col-span-8 relative flex flex-col">
              <GlassInput
                label={t("search.label.train")}
                placeholder={t("search.placeholder.trainInput")}
                value={query}
                required
                maxLength={80}
                pattern=".*\S.*"
                role="combobox"
                aria-expanded={showDropdown && suggestions.length > 0}
                aria-controls={listboxId}
                aria-activedescendant={
                  activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
                }
                onFocus={() => {
                  if (suggestions.length > 0 && !isFiveDigitNumber) setShowDropdown(true);
                }}
                onKeyDown={handleKeyDown}
                onChange={(e) => {
                  setQuery(e.target.value);
                }}
                onClear={() => {
                  setQuery("");
                  setSuggestions([]);
                  setShowDropdown(false);
                  clearLookup();
                }}
                icon={
                  isSearching ? (
                    <Loader2 className="w-5 h-5 text-coral animate-spin" />
                  ) : (
                    <Search className="w-5 h-5" />
                  )
                }
                className="text-base font-medium py-3.5"
                autoComplete="off"
              />

              {/* Automatic Train Identification Preview for 5-digit numbers */}
              {isFiveDigitNumber && (
                <div className="w-full">
                  {isLookingUp && (
                    <div className="mt-2.5 p-3 rounded-xl glass-panel border border-[var(--border-glass)] flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                      <Loader2 className="w-4 h-4 text-coral animate-spin shrink-0" />
                      <span className="font-medium">{t("search.fetching")}</span>
                    </div>
                  )}

                  {lookupData && !isLookingUp && (
                    <div className="mt-2.5 p-3.5 rounded-xl glass-panel-coral border border-coral/35 shadow-coral-glow/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-coral/20 flex items-center justify-center text-coral shrink-0">
                          <Train className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-extrabold text-sm text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                            <span>{lookupData.trainName}</span>
                            {lookupData.type && (
                              <span className="text-[10px] font-bold text-coral px-2 py-0.5 rounded-full bg-coral/15 border border-coral/30">
                                {lookupData.type}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="font-medium">
                              {lookupData.source}{" "}
                              {lookupData.sourceCode ? `(${lookupData.sourceCode})` : ""}
                            </span>
                            <ArrowRight className="w-3 h-3 text-coral" />
                            <span className="font-medium">
                              {lookupData.destination}{" "}
                              {lookupData.destinationCode
                                ? `(${lookupData.destinationCode})`
                                : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-[11px] text-coral font-bold flex items-center gap-1 self-start sm:self-auto">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t("search.identified")}</span>
                      </div>
                    </div>
                  )}

                  {lookupError && !isLookingUp && (
                    <div className="mt-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{lookupError}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Autocomplete Suggestions Dropdown */}
              {showDropdown && suggestions.length > 0 && !isFiveDigitNumber && (
                <div
                  id={listboxId}
                  role="listbox"
                  className="absolute left-0 right-0 top-full mt-2 z-50 glass-panel-elevated rounded-2xl p-2 border border-[var(--border-glass)] shadow-xl max-h-72 overflow-y-auto"
                >
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center justify-between">
                    <span>{t("search.matchingTrains")}</span>
                    <span className="text-coral">
                      {suggestions.length} {t("search.found")}
                    </span>
                  </div>
                  {suggestions.map((train, idx) => (
                    <button
                      key={train.trainNumber}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={idx === activeIndex}
                      type="button"
                      onClick={() => handleSelectTrain(train)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between group cursor-pointer ${
                        idx === activeIndex
                          ? "bg-coral/15 border-coral/35"
                          : "border-transparent hover:bg-coral/10 hover:border-coral/20"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-coral/15 flex items-center justify-center text-coral shrink-0">
                          <Train className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[var(--text-primary)] group-hover:text-coral transition-colors truncate">
                            {train.trainNumber} — {train.trainName}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5 truncate">
                            <span>
                              {train.source.name} ({train.source.code})
                            </span>
                            <ArrowRight className="w-3 h-3 text-coral shrink-0" />
                            <span>
                              {train.destination.name} ({train.destination.code})
                            </span>
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-coral shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Journey Origin Date Picker + Yesterday / Today / Tomorrow Quick Pills */}
            <div className="md:col-span-4">
              <div className="w-full flex flex-col gap-1.5">
                <label
                  htmlFor="journey-date-input"
                  className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  {t("search.label.date")} (IST)
                </label>
                <div className="relative flex items-center">
                  <Calendar className="absolute left-3.5 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    id="journey-date-input"
                    type="date"
                    required
                    aria-label={t("search.label.date")}
                    value={journeyDate}
                    onChange={(e) => setJourneyDate(e.target.value)}
                    className="w-full rounded-xl pl-11 pr-4 py-3 text-sm glass-panel text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-coral/50 cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  {[
                    {
                      label: language === "hi" ? "कल (बीता)" : "Yesterday",
                      val: yesterdayIST,
                    },
                    {
                      label: language === "hi" ? "आज" : "Today",
                      val: todayIST,
                    },
                    {
                      label: language === "hi" ? "कल" : "Tomorrow",
                      val: tomorrowIST,
                    },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setJourneyDate(opt.val)}
                      className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        journeyDate === opt.val
                          ? "bg-coral text-white border-coral"
                          : "glass-panel text-[var(--text-secondary)] hover:text-coral border-[var(--border-glass)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Sparkles className="w-4 h-4 text-coral shrink-0" />
              <span>{t("search.telemetry")}</span>
            </div>
            <GlassButton
              type="submit"
              variant="primary"
              size="lg"
              className="w-full sm:w-auto min-w-[200px]"
            >
              <span>{t("search.trackLive")}</span>
              <ArrowRight className="w-4 h-4" />
            </GlassButton>
          </div>
        </form>

        {/* Popular Real Trains Chips */}
        <div className="mt-6 pt-5 border-t border-[var(--border-glass)]">
          <div className="flex items-center gap-2 mb-2.5">
            <Train className="w-3.5 h-3.5 text-coral" />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t("search.popular")}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {POPULAR_TRAINS.map((train) => (
              <button
                key={train.number}
                type="button"
                onClick={() => {
                  setQuery(train.number);
                  router.push(
                    `/train-status?train=${train.number}&date=${encodeURIComponent(journeyDate)}`
                  );
                }}
                className="px-3 py-1.5 rounded-xl glass-panel text-xs text-[var(--text-secondary)] hover:text-coral hover:border-coral/40 transition-all flex items-center gap-2 cursor-pointer group"
              >
                <span className="font-bold text-coral">{train.number}</span>
                <span className="font-medium text-[var(--text-primary)]">{train.name}</span>
                <span className="text-[10px] text-[var(--text-muted)] hidden sm:inline">
                  ({train.route})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Saved Favourites Quick Chips */}
        {favourites.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[var(--border-glass)]">
            <div className="flex items-center gap-2 mb-2">
              <Bookmark className="w-3.5 h-3.5 text-coral fill-coral" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t("nav.favourites")}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {favourites.slice(0, 5).map((fav) => (
                <button
                  key={fav.trainNumber}
                  type="button"
                  onClick={() => {
                    setQuery(fav.trainNumber);
                    router.push(
                      `/train-status?train=${fav.trainNumber}&date=${encodeURIComponent(journeyDate)}`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-coral/10 hover:bg-coral/20 text-xs font-semibold text-coral border border-coral/25 transition-all cursor-pointer"
                >
                  {fav.trainNumber} · {fav.sourceCode} → {fav.destinationCode}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Recent Searches Chips */}
        {recents.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[var(--border-glass)]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {t("search.recentSearches")}
                </span>
              </div>
              <button
                type="button"
                onClick={clearRecents}
                className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-coral cursor-pointer"
              >
                {t("search.clear")}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recents.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setQuery(item.query);
                    router.push(
                      `/train-status?train=${encodeURIComponent(item.query)}&date=${encodeURIComponent(journeyDate)}`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] hover:bg-coral/10 hover:text-coral text-xs text-[var(--text-secondary)] border border-[var(--border-glass)] transition-all cursor-pointer"
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
};
