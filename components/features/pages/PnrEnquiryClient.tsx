"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Ticket,
  Search,
  ExternalLink,
  AlertTriangle,
  Train,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput } from "@/components/ui/GlassInput";
import { GlassButton } from "@/components/ui/GlassButton";
import { PnrStatusResult } from "@/types/railway";

export function PnrEnquiryClient() {
  const [pnr, setPnr] = useState("");
  const [result, setResult] = useState<PnrStatusResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pnr.trim();
    if (!/^\d{10}$/.test(clean)) {
      setError("Please enter a valid 10-digit Indian Railways PNR number.");
      return;
    }

    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/pnr?pnr=${encodeURIComponent(clean)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error?.message || "PNR status unavailable.");
      } else {
        setResult(json.data);
      }
    } catch {
      setError("Unable to reach PNR service. Please verify on Indian Railways directly.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 py-4">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Ticket className="w-3.5 h-3.5" />
          <span>PNR RESERVATION ENQUIRY</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Check <span className="text-coral">PNR Status</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Enter your 10-digit PNR number to query authorized passenger reservation status or open Indian Railways PNR Enquiry.
        </p>
      </div>

      <GlassCard variant="elevated" className="p-6 md:p-8 border border-[var(--border-glass)]">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <GlassInput
              label="10-Digit PNR Number"
              placeholder="e.g. 2415678910"
              value={pnr}
              maxLength={10}
              inputMode="numeric"
              pattern="\d{10}"
              required
              onChange={(e) => setPnr(e.target.value.replace(/\D/g, "").slice(0, 10))}
              onClear={() => {
                setPnr("");
                setError(null);
                setResult(null);
              }}
              icon={<Ticket className="w-4 h-4 text-coral" />}
            />
          </div>
          <GlassButton
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            className="w-full sm:w-auto min-w-[160px]"
          >
            <Search className="w-4 h-4 mr-1.5" />
            Check PNR
          </GlassButton>
        </form>

        <div className="mt-5 pt-4 border-t border-[var(--border-glass)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            PNR queries are never fabricated or cached locally.
          </span>
          <a
            href="https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html?locale=e"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-coral hover:underline inline-flex items-center gap-1"
          >
            <span>Official Indian Railways PNR Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </GlassCard>

      {error && (
        <GlassCard className="p-5 border border-amber-500/35 bg-amber-500/5 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-[var(--text-secondary)] space-y-1">
              <p className="font-bold text-sm text-[var(--text-primary)]">
                Live PNR Feed Unavailable
              </p>
              <p>{error}</p>
            </div>
          </div>
          <div>
            <a
              href="https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html?locale=e"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coral text-white text-xs font-bold"
            >
              <span>Check on Official Indian Railways PNR</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </GlassCard>
      )}

      {result && (
        <GlassCard variant="elevated" className="p-6 border border-[var(--border-glass)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-glass)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-coral/15 text-coral flex items-center justify-center">
                <Train className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-lg text-[var(--text-primary)]">
                  {result.trainNumber} — {result.trainName}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  PNR: {result.pnr} • Journey Date: {result.journeyDate} • Class:{" "}
                  {result.journeyClass}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-coral/15 text-coral border border-coral/30">
              {result.chartStatus}
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <span>
              {result.boardingPoint.name} ({result.boardingPoint.code})
            </span>
            <ArrowRight className="w-4 h-4 text-coral" />
            <span>
              {result.destinationStation.name} ({result.destinationStation.code})
            </span>
          </div>

          <div className="space-y-2">
            {result.passengers.map((p) => (
              <div
                key={p.passengerNumber}
                className="p-3 rounded-xl glass-panel flex items-center justify-between text-xs"
              >
                <span className="font-bold text-[var(--text-primary)]">
                  Passenger {p.passengerNumber}
                </span>
                <span className="text-[var(--text-muted)]">
                  Booking: {p.bookingStatus}
                </span>
                <span className="font-extrabold text-coral">
                  Current: {p.currentStatus}
                  {p.coach ? ` (${p.coach}/${p.berth || ""})` : ""}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--border-glass)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">
              Source: {result.dataSource} ({result.freshness})
            </span>
            <Link
              href={`/train-status?train=${result.trainNumber}&date=${encodeURIComponent(result.journeyDate)}`}
              className="font-bold text-coral hover:underline inline-flex items-center gap-1"
            >
              <span>Track Live Train</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
