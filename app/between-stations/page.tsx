import React from "react";
import { BetweenStationsForm } from "@/components/features/BetweenStationsForm";
import { Train, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Trains Between Stations — RailTrack India",
  description:
    "Find all direct Indian Railway trains between two stations with departure/arrival schedules, running days, and travel duration.",
};

export default function BetweenStationsPage() {
  return (
    <div className="w-full space-y-8 py-4">
      <div className="max-w-2xl mx-auto text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-panel border-coral/30 text-xs font-bold text-coral">
          <Train className="w-3.5 h-3.5" />
          <span>DIRECT CORRIDOR SEARCH</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
          Trains Between <span className="text-coral">Stations</span>
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Search direct schedules, operating frequencies and journey durations across Indian Railways.
        </p>
      </div>

      <BetweenStationsForm />
    </div>
  );
}
