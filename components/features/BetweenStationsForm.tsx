"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  Calendar,
  Clock,
  ArrowRight,
  Search,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { GlassButton } from "../ui/GlassButton";
import { StationAutocompleteInput } from "./StationAutocompleteInput";
import { CatalogMatches } from "./CatalogMatches";
import { TrainsBetweenResult } from "@/types/railway";
import { getISTTodayDate } from "@/lib/time/ist";

export const BetweenStationsForm: React.FC = () => {
  const [fromStation, setFromStation] = useState("NDLS");
  const [toStation, setToStation] = useState("DBG");
  const [journeyDate, setJourneyDate] = useState(() => getISTTodayDate());

  const [results, setResults] = useState<TrainsBetweenResult[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [directory, setDirectory] = useState(false);

  React.useEffect(() => {
    setDirectory(false);
    setResults(null);
    setError(null);
  }, [fromStation, toStation, journeyDate]);

  const handleSwap = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFrom = fromStation.trim().toUpperCase();
    const cleanTo = toStation.trim().toUpperCase();

    if (!cleanFrom || !cleanTo) {
      setError("Please select or enter both origin and destination station codes.");
      return;
    }

    if (cleanFrom === cleanTo) {
      setError("Origin and destination stations cannot be the same.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch(
        `/api/trains/between?from=${encodeURIComponent(cleanFrom)}&to=${encodeURIComponent(cleanTo)}&date=${encodeURIComponent(journeyDate)}`
      );
      const json = await res.json();

      if (!json.success) {
        setDirectory(res.status === 503);
        setError(json.error?.message || "Failed to search trains");
        setResults([]);
      } else {
        setResults(json.data);
      }
    } catch {
      setError("Network or server connection failure. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <GlassCard variant="elevated" className="overflow-visible p-6 md:p-8 border border-[var(--border-glass)]">
        <form onSubmit={handleSearch} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-end">
            <div className="md:col-span-4">
              <StationAutocompleteInput
                label="From Station"
                placeholder="Station name or code (e.g., NDLS, New Delhi)"
                value={fromStation}
                onChangeCode={setFromStation}
                required
              />
            </div>

            <div className="md:col-span-1 flex items-center justify-center pb-1">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap origin and destination"
                className="w-10 h-10 rounded-xl glass-panel flex items-center justify-center text-[var(--text-muted)] hover:text-coral hover:border-coral/40 transition-all cursor-pointer"
              >
                <ArrowRightLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-4">
              <StationAutocompleteInput
                label="To Station"
                placeholder="Station name or code (e.g., DBG, Darbhanga)"
                value={toStation}
                onChangeCode={setToStation}
                required
              />
            </div>

            <div className="md:col-span-2">
              <div className="w-full flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Date (IST)
                </label>
                <div className="relative flex items-center">
                  <Calendar className="absolute left-3.5 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    type="date"
                    value={journeyDate}
                    onChange={(e) => setJourneyDate(e.target.value)}
                    className="w-full rounded-xl pl-10 pr-3 py-3 text-xs glass-panel text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-coral/50 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium">
              {error}{" "}
              <a
                className="underline font-bold"
                href="https://www.irctc.co.in/nget/train-search"
                target="_blank"
                rel="noreferrer"
              >
                Open IRCTC ↗
              </a>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <GlassButton
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              className="w-full sm:w-auto min-w-[180px]"
            >
              <Search className="w-4 h-4 mr-1.5" />
              Search Trains
            </GlassButton>
          </div>
        </form>

        <div className="mt-5 pt-4 border-t border-[var(--border-glass)] flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
          <span className="font-bold uppercase tracking-wider text-[10px]">
            Popular Corridors:
          </span>
          {[
            { label: "Delhi ⇄ Darbhanga", from: "NDLS", to: "DBG" },
            { label: "Mumbai ⇄ Delhi", from: "MMCT", to: "NDLS" },
            { label: "Delhi ⇄ Bhopal", from: "NDLS", to: "RKMP" },
            { label: "Delhi ⇄ Varanasi", from: "NDLS", to: "BSB" },
            { label: "Howrah ⇄ Delhi", from: "HWH", to: "NDLS" },
          ].map((route, idx) => (
            <React.Fragment key={route.label}>
              {idx > 0 && <span>•</span>}
              <button
                type="button"
                onClick={() => {
                  setFromStation(route.from);
                  setToStation(route.to);
                }}
                className="hover:text-coral underline cursor-pointer"
              >
                {route.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      </GlassCard>

      {directory && (
        <CatalogMatches from={fromStation.trim()} to={toStation.trim()} date={journeyDate} />
      )}

      {results !== null && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-extrabold text-lg text-[var(--text-primary)]">
              Available Trains ({results.length})
            </h3>
            <span className="text-xs text-[var(--text-muted)]">
              {fromStation} → {toStation} on {journeyDate} (IST)
            </span>
          </div>

          {results.length === 0 ? (
            <GlassCard className="p-8 text-center text-[var(--text-secondary)]">
              <Clock className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
              <p className="font-bold text-base text-[var(--text-primary)]">
                No direct trains found between {fromStation} and {toStation}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Try nearby terminal stations (e.g. ANVT/NDLS, PNBE/RJPB) or check IRCTC for connecting trains.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {results.map((train) => (
                <GlassCard
                  key={train.trainNumber}
                  variant="interactive"
                  className="p-5 md:p-6 border border-[var(--border-glass)]"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-extrabold text-lg text-coral">
                          {train.trainNumber}
                        </span>
                        <span className="font-bold text-base text-[var(--text-primary)]">
                          {train.trainName}
                        </span>
                        {train.type && (
                          <span className="text-[10px] font-bold text-coral px-2 py-0.5 rounded-full bg-coral/10 border border-coral/25">
                            {train.type}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] flex-wrap pt-1">
                        <span>
                          Runs:{" "}
                          <strong className="text-[var(--text-secondary)]">
                            {train.runningDays.join(", ")}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Classes:{" "}
                          <strong className="text-[var(--text-secondary)]">
                            {train.classes.join(", ")}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-[var(--border-glass)] flex-wrap">
                      <div className="text-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                          Departure
                        </span>
                        <span className="text-base font-extrabold text-[var(--text-primary)] block mt-0.5">
                          {train.fromDepartureTime}
                        </span>
                        <span className="text-[11px] font-bold text-coral block">
                          {fromStation}
                        </span>
                      </div>

                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-[var(--text-muted)] font-semibold">
                          {train.durationFormatted}
                        </span>
                        <div className="w-16 h-0.5 bg-coral/40 relative my-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-coral absolute right-0 -top-[2px]" />
                        </div>
                        <span className="text-[9px] text-[var(--text-muted)] uppercase">
                          Scheduled
                        </span>
                      </div>

                      <div className="text-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                          Arrival
                        </span>
                        <span className="text-base font-extrabold text-[var(--text-primary)] block mt-0.5">
                          {train.toArrivalTime}
                        </span>
                        <span className="text-[11px] font-bold text-coral block">
                          {toStation}
                        </span>
                      </div>

                      <Link
                        href={`/train-status?train=${train.trainNumber}&date=${encodeURIComponent(journeyDate)}`}
                        className="px-4 py-2 rounded-xl bg-coral text-white text-xs font-bold shadow-coral-glow hover:bg-coral-600 transition-all flex items-center gap-1.5"
                      >
                        <span>Track</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
