import Link from "next/link";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import { getAllCatalogTrains } from "@/lib/data/catalog";

export function CatalogMatches({
  from,
  to,
  date,
}: {
  from: string;
  to?: string;
  date?: string;
}) {
  const cleanFrom = from.trim().toUpperCase();
  const cleanTo = to?.trim().toUpperCase();

  const matches: Array<{
    trainNumber: string;
    trainName: string;
    sourceCode: string;
    destinationCode: string;
  }> = [];
  const seen = new Set<string>();

  for (const t of Object.values(VERIFIED_SCHEDULES)) {
    const start = t.stops.findIndex((s) => s.station.code === cleanFrom);
    const hasTo = !cleanTo || t.stops.some((s, i) => i > start && s.station.code === cleanTo);
    if (start >= 0 && hasTo) {
      seen.add(t.trainNumber);
      matches.push({
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        sourceCode: t.source.code,
        destinationCode: t.destination.code,
      });
    }
  }

  for (const t of getAllCatalogTrains()) {
    if (seen.has(t.trainNumber)) continue;
    const hit = cleanTo
      ? t.source.code === cleanFrom && t.destination.code === cleanTo
      : t.source.code === cleanFrom || t.destination.code === cleanFrom;
    if (hit) {
      seen.add(t.trainNumber);
      matches.push({
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        sourceCode: t.source.code,
        destinationCode: t.destination.code,
      });
      if (matches.length >= 25) break;
    }
  }

  return (
    <section className="glass-panel rounded-2xl p-5 space-y-3 border border-[var(--border-glass)]">
      <h2 className="font-bold text-base text-[var(--text-primary)]">
        Scheduled Catalog Matches · {cleanFrom}
        {cleanTo ? ` → ${cleanTo}` : ""}
      </h2>
      <p className="text-xs text-[var(--text-muted)]">
        Static timetable directory matches (non-live). Verify current timings on NTES before travel.
      </p>
      {matches.length === 0 && (
        <p className="text-sm text-[var(--text-secondary)]">
          No scheduled catalog match found for this station filter.
        </p>
      )}
      {matches.map((t) => (
        <Link
          key={t.trainNumber}
          className="flex flex-wrap justify-between gap-2 py-3 border-t border-[var(--border-glass)] text-sm hover:text-coral transition-colors"
          href={`/train-status?train=${t.trainNumber}${date ? `&date=${encodeURIComponent(date)}` : ""}`}
        >
          <strong>
            {t.trainNumber} · {t.trainName}
          </strong>
          <span className="text-xs font-semibold text-coral">
            {t.sourceCode} → {t.destinationCode} · View →
          </span>
        </Link>
      ))}
    </section>
  );
}
