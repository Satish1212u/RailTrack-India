import {
  CatalogTrainEntry,
  getAllCatalogStations,
  getAllCatalogTrains,
  getStationFromCatalog,
  getTrainFromCatalog,
} from "@/lib/data/catalog";
import {
  VERIFIED_SCHEDULES,
  VerifiedScheduleDefinition,
} from "@/lib/data/verifiedSchedules";
import { findTrainsBetweenInCatalog } from "@/lib/search/catalogSearch";
import {
  StationReference,
  TrainRouteResult,
  TrainsBetweenResult,
} from "@/types/railway";
import { FaqItem } from "./schema";

export interface StationSeoProfile {
  station: StationReference;
  originatingTrains: CatalogTrainEntry[];
  terminatingTrains: CatalogTrainEntry[];
  verifiedHaltingTrains: VerifiedScheduleDefinition[];
  totalConnectedCount: number;
  popularDestinations: Array<{ code: string; name: string; count: number }>;
  nearbyOrSameZoneStations: StationReference[];
  isIndexable: boolean;
  faqs: FaqItem[];
}

export interface CorridorSeoProfile {
  slug: string;
  reverseSlug: string;
  from: StationReference;
  to: StationReference;
  trains: TrainsBetweenResult[];
  fastestDuration: string | null;
  classesAvailable: string[];
  hasVerifiedFlagship: boolean;
  isIndexable: boolean;
  faqs: FaqItem[];
}

interface StationTrafficBucket {
  originating: CatalogTrainEntry[];
  terminating: CatalogTrainEntry[];
  verifiedHalts: VerifiedScheduleDefinition[];
  connectedCount: number;
}

let cachedStationBuckets: Map<string, StationTrafficBucket> | null = null;
let cachedIndexableStations: StationReference[] | null = null;
let cachedCorridorCounts: Array<{
  fromCode: string;
  toCode: string;
  slug: string;
  count: number;
}> | null = null;

function ensureStationBuckets(): Map<string, StationTrafficBucket> {
  if (cachedStationBuckets) return cachedStationBuckets;
  const buckets = new Map<string, StationTrafficBucket>();

  const ensureBucket = (code: string): StationTrafficBucket => {
    let b = buckets.get(code);
    if (!b) {
      b = {
        originating: [],
        terminating: [],
        verifiedHalts: [],
        connectedCount: 0,
      };
      buckets.set(code, b);
    }
    return b;
  };

  for (const t of getAllCatalogTrains()) {
    ensureBucket(t.source.code).originating.push(t);
    ensureBucket(t.destination.code).terminating.push(t);
  }

  for (const sched of Object.values(VERIFIED_SCHEDULES)) {
    const seenInTrain = new Set<string>();
    for (const stop of sched.stops) {
      const code = stop.station.code;
      if (seenInTrain.has(code)) continue;
      seenInTrain.add(code);
      ensureBucket(code).verifiedHalts.push(sched);
    }
  }

  for (const [, bucket] of buckets) {
    const uniqTrains = new Set<string>();
    for (const t of bucket.originating) uniqTrains.add(t.trainNumber);
    for (const t of bucket.terminating) uniqTrains.add(t.trainNumber);
    for (const v of bucket.verifiedHalts) uniqTrains.add(v.trainNumber);
    bucket.connectedCount = uniqTrains.size;
  }

  cachedStationBuckets = buckets;
  return buckets;
}

export function getVerifiedTrainNumbers(): string[] {
  return Object.keys(VERIFIED_SCHEDULES);
}

export function isTrainPageIndexable(routeData: TrainRouteResult): boolean {
  if (VERIFIED_SCHEDULES[routeData.trainNumber]) return true;
  if (
    routeData.dataSource?.includes("Endpoints Only") ||
    routeData.stops.length < 3
  ) {
    return false;
  }
  return true;
}

export function getRelatedTrains(
  routeData: TrainRouteResult,
  limit = 6
): CatalogTrainEntry[] {
  const candidates: Array<{ score: number; train: CatalogTrainEntry }> = [];
  for (const t of getAllCatalogTrains()) {
    if (t.trainNumber === routeData.trainNumber) continue;
    let score = 0;
    if (
      t.source.code === routeData.destination.code &&
      t.destination.code === routeData.source.code
    ) {
      score = 100; // Reverse pair
    } else if (
      t.source.code === routeData.source.code &&
      t.destination.code === routeData.destination.code
    ) {
      score = 90; // Same corridor
    } else if (
      t.source.code === routeData.source.code ||
      t.destination.code === routeData.destination.code
    ) {
      score = 50;
    } else if (
      t.source.code === routeData.destination.code ||
      t.destination.code === routeData.source.code
    ) {
      score = 35;
    }
    if (score > 0) {
      if (VERIFIED_SCHEDULES[t.trainNumber]) score += 20;
      candidates.push({ score, train: t });
    }
  }
  candidates.sort(
    (a, b) =>
      b.score - a.score ||
      a.train.trainNumber.localeCompare(b.train.trainNumber)
  );
  return candidates.slice(0, limit).map((c) => c.train);
}

export function getStationSeoProfile(codeRaw: string): StationSeoProfile | null {
  const code = codeRaw.trim().toUpperCase();
  if (!/^[A-Z0-9]{1,6}$/.test(code)) return null;

  const station = getStationFromCatalog(code);
  if (!station) return null;

  const buckets = ensureStationBuckets();
  const bucket = buckets.get(code) || {
    originating: [],
    terminating: [],
    verifiedHalts: [],
    connectedCount: 0,
  };

  const hasMeta = Boolean(station.coordinates && (station.state || station.zone));
  const isPriorityEndpoint = Object.values(VERIFIED_SCHEDULES).some(
    (s) => s.source.code === code || s.destination.code === code
  );
  const isIndexable =
    Boolean(station.coordinates) &&
    hasMeta &&
    (bucket.connectedCount >= 5 || isPriorityEndpoint);

  const destMap = new Map<string, { code: string; name: string; count: number }>();
  for (const t of bucket.originating) {
    const existing = destMap.get(t.destination.code) || {
      code: t.destination.code,
      name: t.destination.name,
      count: 0,
    };
    existing.count += 1;
    destMap.set(t.destination.code, existing);
  }
  const popularDestinations = Array.from(destMap.values())
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
    .slice(0, 8);

  const nearbyOrSameZoneStations = getIndexableStations()
    .filter(
      (s) =>
        s.code !== code &&
        ((station.zone && s.zone === station.zone) ||
          (station.state && s.state === station.state))
    )
    .slice(0, 8);

  const faqs: FaqItem[] = [
    {
      question: `How many trains connect ${station.name} (${station.code}) in the RailTrack India directory?`,
      answer: `${station.name} (${station.code}) connects ${bucket.originating.length} originating trains, ${bucket.terminating.length} terminating trains, and ${bucket.verifiedHalts.length} multi-stop verified express corridors across ${station.zone || "Indian"} Railway zone${station.state ? ` in ${station.state}` : ""}.`,
    },
    {
      question: `How can I check live arrivals and departures at ${station.name} (${station.code})?`,
      answer: `Open the Live Station Board for ${station.code} on RailTrack India to query upcoming arrivals, expected departures, delays in minutes, and platform announcements from verified live feeds or NTES.`,
    },
    {
      question: `Which major routes start from ${station.name} (${station.code})?`,
      answer:
        popularDestinations.length > 0
          ? `Frequent direct services from ${station.name} (${station.code}) run toward ${popularDestinations
              .slice(0, 4)
              .map((d) => `${d.name} (${d.code})`)
              .join(", ")}.`
          : `Use the Trains Between Stations enquiry tool to check direct trains departing from ${station.name} (${station.code}).`,
    },
  ];

  return {
    station,
    originatingTrains: bucket.originating.slice(0, 40),
    terminatingTrains: bucket.terminating.slice(0, 40),
    verifiedHaltingTrains: bucket.verifiedHalts,
    totalConnectedCount: bucket.connectedCount,
    popularDestinations,
    nearbyOrSameZoneStations,
    isIndexable,
    faqs,
  };
}

export function getIndexableStations(limit?: number): StationReference[] {
  if (!cachedIndexableStations) {
    const buckets = ensureStationBuckets();
    const list = getAllCatalogStations()
      .filter((s) => {
        if (!s.coordinates || (!s.state && !s.zone)) return false;
        const b = buckets.get(s.code);
        return Boolean(b && b.connectedCount >= 5);
      })
      .sort((a, b) => {
        const countA = buckets.get(a.code)?.connectedCount || 0;
        const countB = buckets.get(b.code)?.connectedCount || 0;
        return countB - countA || a.code.localeCompare(b.code);
      });
    cachedIndexableStations = list;
  }
  return typeof limit === "number"
    ? cachedIndexableStations.slice(0, limit)
    : cachedIndexableStations;
}

export function formatCorridorSlug(fromCode: string, toCode: string): string {
  return `${fromCode.trim().toLowerCase()}-to-${toCode.trim().toLowerCase()}`;
}

export function parseCorridorSlug(
  slug: string
): { fromCode: string; toCode: string } | null {
  const match = slug.trim().toLowerCase().match(/^([a-z0-9]{1,6})-to-([a-z0-9]{1,6})$/);
  if (!match) return null;
  const fromCode = match[1].toUpperCase();
  const toCode = match[2].toUpperCase();
  if (fromCode === toCode) return null;
  return { fromCode, toCode };
}

function durationToMinutes(formatted: string): number {
  const h = Number(formatted.match(/(\d+)h/)?.[1] || 999);
  const m = Number(formatted.match(/(\d+)m/)?.[1] || 0);
  return h * 60 + m;
}

export function getCorridorSeoProfile(
  fromCodeRaw: string,
  toCodeRaw: string
): CorridorSeoProfile | null {
  const from = getStationFromCatalog(fromCodeRaw);
  const to = getStationFromCatalog(toCodeRaw);
  if (!from || !to || from.code === to.code) return null;

  const trains = findTrainsBetweenInCatalog(from.code, to.code);
  const hasVerifiedFlagship = trains.some((t) =>
    Boolean(VERIFIED_SCHEDULES[t.trainNumber])
  );
  const isIndexable = trains.length >= 2 || hasVerifiedFlagship;

  let fastestDuration: string | null = null;
  let bestMins = Infinity;
  const classesSet = new Set<string>();
  for (const tr of trains) {
    const mins = durationToMinutes(tr.durationFormatted);
    if (mins < bestMins) {
      bestMins = mins;
      fastestDuration = tr.durationFormatted;
    }
    for (const c of tr.classes) classesSet.add(c);
  }

  const slug = formatCorridorSlug(from.code, to.code);
  const reverseSlug = formatCorridorSlug(to.code, from.code);

  const faqs: FaqItem[] = [
    {
      question: `How many trains run between ${from.name} (${from.code}) and ${to.name} (${to.code})?`,
      answer:
        trains.length > 0
          ? `RailTrack India lists ${trains.length} direct or verified corridor train${trains.length === 1 ? "" : "s"} connecting ${from.name} (${from.code}) to ${to.name} (${to.code}), including ${trains
              .slice(0, 3)
              .map((t) => `${t.trainNumber} ${t.trainName}`)
              .join(", ")}.`
          : `No direct origin-destination match was found in the catalog between ${from.code} and ${to.code}. Check connecting routes or live station departures.`,
    },
    {
      question: `What is the fastest train duration from ${from.name} to ${to.name}?`,
      answer: fastestDuration
        ? `Among cataloged services on the ${from.code} to ${to.code} route, scheduled end-to-end travel duration starts around ${fastestDuration} depending on train category and halts.`
        : `Check individual train timetables on RailTrack India for exact segment duration between ${from.code} and ${to.code}.`,
    },
    {
      question: `Can I track live running status for trains between ${from.code} and ${to.code}?`,
      answer: `Yes. Click Live Status on any listed train between ${from.name} and ${to.name} to view real-time station observations, delay minutes, expected arrivals, and interactive corridor tracking.`,
    },
  ];

  return {
    slug,
    reverseSlug,
    from,
    to,
    trains,
    fastestDuration,
    classesAvailable: Array.from(classesSet),
    hasVerifiedFlagship,
    isIndexable,
    faqs,
  };
}

export function getSitemapCorridors(limit = 300) {
  if (!cachedCorridorCounts) {
    const pairMap = new Map<
      string,
      { fromCode: string; toCode: string; slug: string; count: number }
    >();

    // Seed verified flagship pairs + intermediate major legs
    const priorityPairs: Array<[string, string]> = [
      ["NDLS", "DBG"],
      ["DBG", "NDLS"],
      ["CNB", "DBG"],
      ["NDLS", "CNB"],
      ["DBG", "ANVT"],
      ["LLP", "NDLS"],
      ["MMCT", "NDLS"],
      ["NDLS", "MMCT"],
      ["NDLS", "RKMP"],
      ["NDLS", "BSB"],
      ["HWH", "NDLS"],
      ["NDLS", "HWH"],
      ["AII", "BDTS"],
      ["NDLS", "TVC"],
      ["RJPB", "NDLS"],
      ["NDLS", "RJPB"],
      ["NDLS", "GKP"],
      ["NDLS", "PNBE"],
      ["NDLS", "PRYJ"],
      ["NDLS", "LKO"],
    ];

    for (const [f, t] of priorityPairs) {
      const slug = formatCorridorSlug(f, t);
      pairMap.set(slug, { fromCode: f, toCode: t, slug, count: 50 });
    }

    for (const tr of getAllCatalogTrains()) {
      if (tr.source.code === tr.destination.code) continue;
      if (!getStationFromCatalog(tr.source.code) || !getStationFromCatalog(tr.destination.code)) {
        continue;
      }
      const slug = formatCorridorSlug(tr.source.code, tr.destination.code);
      const cur = pairMap.get(slug) || {
        fromCode: tr.source.code,
        toCode: tr.destination.code,
        slug,
        count: 0,
      };
      cur.count += 1;
      pairMap.set(slug, cur);
    }

    cachedCorridorCounts = Array.from(pairMap.values())
      .filter((p) => p.count >= 3)
      .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
  }
  return cachedCorridorCounts.slice(0, limit);
}

export function getCatalogTrainSummaryForSeo(
  trainNumber: string
): CatalogTrainEntry | undefined {
  return getTrainFromCatalog(trainNumber);
}
