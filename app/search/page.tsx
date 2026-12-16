"use client";

import React, { useState, useEffect, Suspense, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import { TrainSearchResult } from "@/types/railway";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/GlassInput";
import { GlassButton } from "@/components/ui/GlassButton";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { getISTTodayDate } from "@/lib/time/ist";

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams.get("q") || "";
  const date = searchParams.get("date") || getISTTodayDate();

  const [searchError, setSearchError] = useState("");
  const requestId = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const [query, setQuery] = useState(queryParam);
  const [results, setResults] = useState<TrainSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const performSearch = async (text: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const id = ++requestId.current;
    setSearchError("");
    if (!text.trim()) {
      setResults([]);
      setHasSearched(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);

    try {
      const res = await fetch(`/api/trains/search?q=${encodeURIComponent(text)}`, {
        signal: controller.signal,
      });
      const json = await res.json();
      if (id !== requestId.current || controller.signal.aborted) return;
      if (json.success && Array.isArray(json.data)) {
        setResults(json.data);
      } else {
        setSearchError(json.error?.message || "Search unavailable");
        setResults([]);
      }
    } catch (err: any) {
      if (err?.name === "AbortError" || id !== requestId.current) return;
      setSearchError("Search unavailable");
      setResults([]);
    } finally {
      if (id === requestId.current && !controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    if (queryParam) {
      setQuery(queryParam);
      performSearch(queryParam);
    }
    return () => abortRef.current?.abort();
  }, [queryParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean) {
      router.push(
        `/search?q=${encodeURIComponent(clean)}&date=${encodeURIComponent(date)}`
      );
    }
  };

  return (
    <div className="w-full space-y-8 py-4">
      <div className="max-w-2xl mx-auto text-center space-y-2">
        <h1 className="text-3xl font-black text-[var(--text-primary)]">
          Search Indian Railways <span className="text-coral">Catalog</span>
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Lookup trains by 5-digit or partial train number, English or Hindi train name, or station code.
        </p>
      </div>

      <GlassCard
        variant="elevated"
        className="max-w-2xl mx-auto p-4 md:p-6 border border-[var(--border-glass)]"
      >
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <GlassInput
              placeholder="Search train (e.g. 12566, Bihar Sampark Kranti, बिहार संपर्क क्रांति)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              icon={<Search className="w-4 h-4" />}
              autoComplete="off"
            />
          </div>
          <GlassButton type="submit" variant="primary" size="md">
            Search
          </GlassButton>
        </form>
      </GlassCard>

      <div className="max-w-4xl mx-auto">
        {isLoading ? (
          <div className="space-y-4">
            <LoadingSkeleton variant="card" className="h-28" />
            <LoadingSkeleton variant="card" className="h-28" />
          </div>
        ) : searchError ? (
          <p role="alert" className="text-center text-sm text-coral font-semibold">
            {searchError} Try a five-digit train number.
          </p>
        ) : hasSearched && results.length === 0 ? (
          <EmptyState
            title="No Matching Trains Found"
            description={`We couldn't find any train matching "${queryParam}". Try searching by 5-digit train number (e.g. 12566) or partial name.`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map((train) => (
              <GlassCard
                key={train.trainNumber}
                variant="interactive"
                className="p-5 border border-[var(--border-glass)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-lg text-coral">
                        {train.trainNumber}
                      </span>
                      <span className="font-bold text-base text-[var(--text-primary)]">
                        {train.trainName}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-1 flex-wrap">
                      <span>
                        {train.source.name} ({train.source.code})
                      </span>
                      <ArrowRight className="w-3 h-3 text-coral" />
                      <span>
                        {train.destination.name} ({train.destination.code})
                      </span>
                    </div>
                  </div>
                  {train.type && (
                    <span className="text-[10px] font-bold text-coral px-2.5 py-0.5 rounded-full bg-coral/10 border border-coral/25 shrink-0">
                      {train.type}
                    </span>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border-glass)] flex items-center justify-between text-xs">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {train.runningDays?.join(", ") ||
                      (train.departureTime
                        ? `Dep ${train.departureTime} → Arr ${train.arrivalTime}`
                        : "Check operating days")}
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/train/${train.trainNumber}`}
                      className="font-semibold text-[var(--text-secondary)] hover:text-coral"
                    >
                      Timetable
                    </Link>
                    <Link
                      href={`/train-status?train=${train.trainNumber}&date=${encodeURIComponent(date)}`}
                      className="font-bold text-coral hover:underline inline-flex items-center gap-1"
                    >
                      <span>Track Live</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="card" className="h-64" />}>
      <SearchContent />
    </Suspense>
  );
}
