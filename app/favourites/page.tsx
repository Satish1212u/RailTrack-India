"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Train, ArrowRight, Trash2, Activity, Sparkles } from "lucide-react";
import { useFavourites } from "@/lib/hooks/useFavourites";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";

export default function FavouritesPage() {
  const { favourites, isLoaded, toggleFavourite } = useFavourites();

  if (!isLoaded) {
    return (
      <div className="w-full space-y-4 py-8">
        <LoadingSkeleton variant="card" className="h-28" />
        <LoadingSkeleton variant="card" className="h-28" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral mb-2">
            <Bookmark className="w-3.5 h-3.5 fill-coral" />
            <span>LOCAL PINNED DASHBOARD</span>
          </div>
          <h1 className="text-3xl font-black text-[var(--text-primary)] tracking-tight">
            Saved & Favourite <span className="text-coral">Trains</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Instant one-tap live radar access to your daily commutes and tracked journeys.
          </p>
        </div>

        {favourites.length > 0 && (
          <span className="text-xs font-bold text-coral px-3 py-1.5 rounded-xl glass-panel self-start sm:self-auto">
            {favourites.length} Saved {favourites.length === 1 ? "Train" : "Trains"}
          </span>
        )}
      </div>

      {/* Trains List or Empty State */}
      {favourites.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-7 h-7 text-coral" />}
          title="No Favourite Trains Saved"
          description="You haven't bookmarked any trains yet. Click the bookmark icon on any train card or live status view to pin it here."
          action={
            <Link href="/train-status?train=12951">
              <GlassButton variant="primary" size="md">
                <Sparkles className="w-4 h-4 mr-1.5" />
                Explore 12951 Rajdhani
              </GlassButton>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favourites.map((fav) => (
            <GlassCard
              key={fav.trainNumber}
              variant="interactive"
              className="p-5 border border-[var(--border-glass)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-coral/15 flex items-center justify-center text-coral shadow-coral-glow">
                    <Train className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-lg text-coral">
                        {fav.trainNumber}
                      </span>
                      <span className="font-bold text-base text-[var(--text-primary)]">
                        {fav.trainName}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5">
                      <span>{fav.sourceName} ({fav.sourceCode})</span>
                      <ArrowRight className="w-3 h-3 text-coral" />
                      <span>{fav.destinationName} ({fav.destinationCode})</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleFavourite(fav)}
                  className="p-2 rounded-xl glass-panel text-[var(--text-muted)] hover:text-red-500 hover:border-red-500/30 transition-colors cursor-pointer"
                  title="Remove from saved"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-5 pt-3 border-t border-[var(--border-glass)] flex items-center justify-between text-xs">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Pinned on {new Date(fav.addedAt).toLocaleDateString()}
                </span>
                <Link
                  href={`/train-status?train=${fav.trainNumber}`}
                  className="px-3 py-1.5 rounded-lg bg-coral text-white font-bold text-xs shadow-coral-glow hover:bg-coral-600 transition-all inline-flex items-center gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Check Live Status</span>
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
