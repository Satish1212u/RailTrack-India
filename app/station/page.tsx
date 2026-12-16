"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, AlertTriangle, ExternalLink } from "lucide-react";
import { StationBoardResult } from "@/types/railway";
import { StationBoardView } from "@/components/features/StationBoardView";
import { StationAutocompleteInput } from "@/components/features/StationAutocompleteInput";
import { CatalogMatches } from "@/components/features/CatalogMatches";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

const POPULAR_STATIONS = [
  { code: "NDLS", name: "New Delhi" },
  { code: "DBG", name: "Darbhanga" },
  { code: "MMCT", name: "Mumbai Central" },
  { code: "HWH", name: "Howrah" },
  { code: "CNB", name: "Kanpur Central" },
  { code: "BSB", name: "Varanasi" },
];

function StationBoardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeParam = searchParams.get("code") || "NDLS";

  const [query, setQuery] = useState(codeParam);
  const [activeCode, setActiveCode] = useState(codeParam);
  const [board, setBoard] = useState<StationBoardResult | null>(null);
  const [activeType, setActiveType] = useState<"all" | "arrivals" | "departures">("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStationBoard = async (stationCode: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/stations/live?code=${encodeURIComponent(stationCode)}`);
      const json = await res.json();

      if (!json.success) {
        setError(json.error?.message || `Station ${stationCode} live board unavailable`);
        setBoard(null);
      } else {
        setBoard(json.data);
        setActiveCode(stationCode);
      }
    } catch {
      setError("Failed to fetch live station board. Please try again.");
      setBoard(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (codeParam) {
      setQuery(codeParam);
      setActiveCode(codeParam);
      fetchStationBoard(codeParam);
    }
  }, [codeParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim().toUpperCase();
    if (clean) {
      router.push(`/station?code=${encodeURIComponent(clean)}`);
    }
  };

  return (
    <div className="w-full space-y-8 py-2">
      <GlassCard
        variant="elevated"
        className="overflow-visible p-6 md:p-8 border border-[var(--border-glass)] max-w-3xl mx-auto"
      >
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <StationAutocompleteInput
              label="Station Name or Code"
              placeholder="Enter station name or code (e.g. NDLS, Darbhanga, Howrah)"
              value={query}
              onChangeCode={setQuery}
              required
            />
          </div>
          <GlassButton type="submit" variant="primary" size="md" className="w-full sm:w-auto">
            <Search className="w-4 h-4 mr-1.5" />
            Find trains
          </GlassButton>
        </form>

        <div className="mt-4 pt-3 border-t border-[var(--border-glass)] flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
          <span className="font-bold uppercase tracking-wider text-[10px]">
            Major Junctions:
          </span>
          {POPULAR_STATIONS.map((stn) => (
            <button
              key={stn.code}
              type="button"
              onClick={() => router.push(`/station?code=${stn.code}`)}
              className={`hover:text-coral transition-colors cursor-pointer ${
                activeCode === stn.code ? "font-bold text-coral underline" : ""
              }`}
            >
              {stn.name} ({stn.code})
            </button>
          ))}
        </div>
      </GlassCard>

      {isLoading ? (
        <div className="space-y-4">
          <LoadingSkeleton variant="card" className="h-32" />
          <LoadingSkeleton variant="card" className="h-20" />
          <LoadingSkeleton variant="card" className="h-20" />
        </div>
      ) : error ? (
        <div className="space-y-4">
          <GlassCard className="p-5 border border-amber-500/35 bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-[var(--text-secondary)]">
                <p className="font-bold text-[var(--text-primary)]">
                  Live Station Board Unavailable ({activeCode})
                </p>
                <p className="mt-1">{error}</p>
              </div>
            </div>
            <a
              href="https://enquiry.indianrail.gov.in/mntes/"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl bg-coral text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 self-start sm:self-auto"
            >
              <span>Open NTES</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </GlassCard>
          <CatalogMatches from={codeParam.toUpperCase()} />
        </div>
      ) : board ? (
        <StationBoardView
          board={board}
          activeType={activeType}
          onTypeChange={setActiveType}
        />
      ) : null}
    </div>
  );
}

export default function StationPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="card" className="h-64" />}>
      <StationBoardContent />
    </Suspense>
  );
}
