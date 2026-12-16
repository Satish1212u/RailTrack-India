import { z } from "zod";
import {
  LiveStationTrainItem,
  PnrStatusResult,
  RailwayProvider,
  RouteStop,
  StationBoardResult,
  StationReference,
  StationSearchResult,
  TrainLookupResult,
  TrainRouteResult,
  TrainRunningState,
  TrainScheduleResult,
  TrainSearchResult,
  TrainStatusResult,
  TrainsBetweenResult,
} from "@/types/railway";
import { getStationFromCatalog } from "@/lib/data/catalog";
import { searchStationsCatalog, searchTrainsCatalog } from "@/lib/search/catalogSearch";
import { buildRailwayCacheKey, getCachedValue, setCachedValue } from "@/lib/server/cache";
import {
  dedupeInFlight,
  fetchProviderJson,
  ProviderRequestError,
} from "@/lib/server/httpClient";
import {
  assessJourneyDateWindow,
  computeObservationFreshness,
  formatISTTime,
  getISTTodayDate,
} from "@/lib/time/ist";

const railRadarLiveResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z
    .object({
      trainNumber: z.union([z.string(), z.number()]),
      trainName: z.string().optional(),
      name: z.string().optional(),
      startDate: z.string().optional(),
      journeyDate: z.string().optional(),
      lastUpdatedAt: z.string().nullable().optional(),
      updatedAt: z.string().nullable().optional(),
      status: z.string().optional(),
      runningStatus: z.string().optional(),
      isLive: z.boolean().optional(),
      trackingMode: z.string().optional(),
      runningDelayMinutes: z.number().nullable().optional(),
      currentDelayMinutes: z.number().nullable().optional(),
      delayMinutes: z.number().nullable().optional(),
      train: z
        .object({
          number: z.union([z.string(), z.number()]).optional(),
          name: z.string().optional(),
          type: z.string().nullable().optional(),
          distance: z.number().optional(),
          duration: z.number().optional(),
          totalHalts: z.number().optional(),
          runDays: z.array(z.string()).optional(),
          source: z
            .object({
              code: z.string(),
              name: z.string().optional(),
              lat: z.number().optional(),
              lng: z.number().optional(),
            })
            .optional(),
          destination: z
            .object({
              code: z.string(),
              name: z.string().optional(),
              lat: z.number().optional(),
              lng: z.number().optional(),
            })
            .optional(),
        })
        .optional(),
      source: z.object({ code: z.string(), name: z.string().optional() }).optional(),
      origin: z.object({ code: z.string(), name: z.string().optional() }).optional(),
      destination: z.object({ code: z.string(), name: z.string().optional() }).optional(),
      previousHalt: z
        .object({
          stationCode: z.string(),
          stationName: z.string().optional(),
          sequence: z.number().optional(),
          distance: z.number().optional(),
        })
        .nullable()
        .optional(),
      nextHalt: z
        .object({
          stationCode: z.string(),
          stationName: z.string().optional(),
          sequence: z.number().optional(),
          distance: z.number().optional(),
          scheduledArrival: z.string().nullable().optional(),
          expectedArrival: z.string().nullable().optional(),
          platform: z.union([z.string(), z.number()]).nullable().optional(),
          distanceRemainingKm: z.number().optional(),
        })
        .nullable()
        .optional(),
      currentLocation: z
        .object({
          stationCode: z.string().optional(),
          stationName: z.string().optional(),
          sequence: z.number().optional(),
          status: z.string().optional(),
          isHalt: z.boolean().optional(),
          distanceFromOriginKm: z.number().optional(),
          delayMinutes: z.number().nullable().optional(),
          latitude: z.number().optional(),
          longitude: z.number().optional(),
          description: z.string().optional(),
          updatedAt: z.string().optional(),
        })
        .nullable()
        .optional(),
      currentStation: z
        .object({
          code: z.string(),
          name: z.string().optional(),
          platform: z.union([z.string(), z.number()]).nullable().optional(),
        })
        .nullable()
        .optional(),
      lastUpdatedStation: z
        .object({
          code: z.string(),
          name: z.string().optional(),
          observedAt: z.string().optional(),
        })
        .nullable()
        .optional(),
      route: z.array(z.any()).optional(),
      halts: z.array(z.any()).optional(),
      upcomingStops: z.array(z.any()).optional(),
      exceptions: z.array(z.any()).optional(),
    })
    .passthrough(),
  meta: z
    .object({
      timestamp: z.union([z.string(), z.number()]).optional(),
      source: z.string().optional(),
    })
    .passthrough()
    .optional(),
});

function toStationRef(
  code?: string,
  name?: string,
  lat?: number,
  lng?: number
): StationReference {
  const cleanCode = (code || "UNK").trim().toUpperCase();
  const cat = getStationFromCatalog(cleanCode);
  return {
    code: cleanCode,
    name: name?.trim() || cat?.name || cleanCode,
    state: cat?.state,
    zone: cat?.zone,
    coordinates:
      typeof lat === "number" && typeof lng === "number"
        ? { latitude: lat, longitude: lng }
        : cat?.coordinates,
  };
}

function formatMinutesDuration(minutes?: number): string {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0) {
    return "—";
  }
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

function calcHaltMinutes(arr?: string | null, dep?: string | null): number | undefined {
  if (!arr || !dep || arr === "START" || dep === "END") return undefined;
  const aTime = formatISTTime(arr);
  const dTime = formatISTTime(dep);
  const am = /^(\d{2}):(\d{2})$/.exec(aTime);
  const dm = /^(\d{2}):(\d{2})$/.exec(dTime);
  if (!am || !dm) return undefined;
  let diff = Number(dm[1]) * 60 + Number(dm[2]) - (Number(am[1]) * 60 + Number(am[2]));
  if (diff < 0) diff += 1440;
  return diff >= 0 && diff <= 180 ? diff : undefined;
}

function normalizeRunningState(
  raw?: string,
  delayMinutes?: number | null
): TrainRunningState {
  const s = (raw || "").toUpperCase();
  if (s.includes("CANCEL")) return "CANCELLED";
  if (s.includes("DIVERT")) return "DIVERTED";
  if (s.includes("RESCHED")) return "RESCHEDULED";
  if (s.includes("COMPLET") || s.includes("ARRIVED") || s.includes("TERMINAT")) {
    return "COMPLETED";
  }
  if (s.includes("NOT-STARTED") || s.includes("NOT_STARTED") || s.includes("SCHEDULED") || s.includes("UPCOMING")) {
    return "NOT_STARTED";
  }
  if (typeof delayMinutes === "number" && delayMinutes > 5) return "DELAYED";
  if (typeof delayMinutes === "number" && delayMinutes <= 0) return "ON_TIME";
  return "RUNNING";
}

function capitalizeRunDays(days?: string[]): string[] {
  if (!Array.isArray(days)) return [];
  if (days.length === 7) return ["Daily"];
  return days.map((d) => d.charAt(0).toUpperCase() + d.slice(1, 3).toLowerCase());
}

export class RailRadarProvider implements RailwayProvider {
  name = "RailRadar API";
  private baseUrl: string;
  private apiKey: string;
  private timeoutMs: number;

  constructor(config?: { baseUrl?: string; apiKey?: string; timeoutMs?: number }) {
    this.baseUrl = (
      config?.baseUrl ||
      process.env.RAILRADAR_API_BASE_URL ||
      "https://api.railradar.in"
    )
      .trim()
      .replace(/\/$/, "");
    this.apiKey = (config?.apiKey || process.env.RAILRADAR_API_KEY || "").trim();
    this.timeoutMs =
      config?.timeoutMs || Number(process.env.RAILWAY_API_TIMEOUT_MS) || 8000;
  }

  private async request<T>(path: string): Promise<T> {
    if (!this.apiKey) {
      throw new ProviderRequestError(
        "RailRadar API key is not configured on the server.",
        503,
        "CREDENTIALS_REQUIRED"
      );
    }

    return fetchProviderJson<T>({
      providerName: this.name,
      url: `${this.baseUrl}${path}`,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      timeoutMs: this.timeoutMs,
      maxRetries: process.env.VITEST ? 0 : 2,
    });
  }

  async getTrainStatus(trainNumber: string, date?: string): Promise<TrainStatusResult> {
    const clean = trainNumber.trim();
    const cacheKey = buildRailwayCacheKey({
      provider: "railradar",
      operation: "status",
      trainNumber: clean,
      journeyDate: date,
    });
    if (!process.env.VITEST) {
      const cached = getCachedValue<TrainStatusResult>(cacheKey);
      if (cached) return cached;
    }

    return dedupeInFlight(cacheKey, async () => {
      const qs = date ? `?date=${encodeURIComponent(date)}` : "";
      const raw = await this.request<unknown>(
        `/v1/trains/${encodeURIComponent(clean)}/live${qs}`
      );
      const parsed = railRadarLiveResponseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new ProviderRequestError(
          "RailRadar returned an unexpected live status payload.",
          502,
          "INVALID_UPSTREAM_RESPONSE"
        );
      }

      const d = parsed.data.data;
      if (String(d.trainNumber) !== clean) {
        throw new ProviderRequestError(
          "Provider returned status for a different train number.",
          502,
          "TRAIN_IDENTITY_MISMATCH"
        );
      }
      const returnedDate = d.startDate || d.journeyDate;
      if (date && returnedDate && returnedDate !== date) {
        throw new ProviderRequestError(
          "Provider returned status for a different journey date.",
          502,
          "JOURNEY_DATE_MISMATCH"
        );
      }

      const rawRoute = Array.isArray(d.route) ? d.route : Array.isArray(d.halts) ? d.halts : [];
      const routeHalts = rawRoute.filter((r: any) => r.isHalt !== false);

      const delayMinutes =
        typeof d.delayMinutes === "number"
          ? d.delayMinutes
          : typeof d.currentLocation?.delayMinutes === "number"
          ? d.currentLocation.delayMinutes
          : typeof d.runningDelayMinutes === "number"
          ? d.runningDelayMinutes
          : typeof d.currentDelayMinutes === "number"
          ? d.currentDelayMinutes
          : null;

      const observedAtRaw =
        d.lastUpdatedAt ||
        d.updatedAt ||
        d.currentLocation?.updatedAt ||
        d.lastUpdatedStation?.observedAt ||
        (typeof parsed.data.meta?.timestamp === "string"
          ? parsed.data.meta.timestamp
          : "");

      const freshnessInfo = computeObservationFreshness(
        observedAtRaw || null,
        d.isLive === false ? "CACHED" : "LIVE"
      );

      // Map route halts cleanly, strictly separating observed vs predicted times
      const liveStops: RouteStop[] = routeHalts.map((h: any, idx: number) => {
        const isFirst = idx === 0;
        const isLast = idx === routeHalts.length - 1;
        const schArr = isFirst ? "START" : formatISTTime(h.scheduledArrival);
        const schDep = isLast ? "END" : formatISTTime(h.scheduledDeparture);
        const isObserved = h.provenance === "observed" || h.status === "departed" || h.status === "arrived";
        const isPassed = h.status === "departed" || h.passed === true;
        const isCurrentHalt =
          Boolean(d.currentLocation?.stationCode) &&
          d.currentLocation?.stationCode === h.stationCode &&
          d.currentLocation?.isHalt !== false;

        const rawActualArr = h.actualArrival ? formatISTTime(h.actualArrival) : null;
        const rawActualDep = h.actualDeparture ? formatISTTime(h.actualDeparture) : null;

        const stopStatus: RouteStop["status"] = isCurrentHalt
          ? "CURRENT"
          : isPassed
          ? "COMPLETED"
          : "UPCOMING";

        const stopDelay =
          typeof h.delayDeparture === "number"
            ? h.delayDeparture
            : typeof h.delayArrival === "number"
            ? h.delayArrival
            : typeof h.delayMinutes === "number"
            ? h.delayMinutes
            : null;

        return {
          stopNumber: idx + 1,
          station: toStationRef(h.stationCode, h.stationName),
          scheduledArrival: schArr,
          actualArrival: isFirst ? "START" : isObserved ? rawActualArr : null,
          expectedArrival: isFirst
            ? "START"
            : h.expectedArrival
            ? formatISTTime(h.expectedArrival)
            : !isObserved
            ? rawActualArr
            : rawActualArr,
          scheduledDeparture: schDep,
          actualDeparture: isLast ? null : isObserved && isPassed ? rawActualDep : null,
          expectedDeparture: isLast
            ? "END"
            : h.expectedDeparture
            ? formatISTTime(h.expectedDeparture)
            : !isObserved
            ? rawActualDep
            : rawActualDep,
          delayMinutes: stopDelay,
          platform: h.platform ? String(h.platform) : null,
          distanceKm: Math.round(Number(h.distance ?? h.distanceKm ?? 0)),
          dayCount: Number(h.arrivalDay || h.departureDay || h.day || 1),
          status: stopStatus,
          isHalt: true,
          haltMinutes: calcHaltMinutes(schArr, schDep),
        };
      });

      const sourceRaw = d.train?.source || d.source || d.origin;
      const destRaw = d.train?.destination || d.destination;
      const sourceStation = sourceRaw
        ? toStationRef(
            sourceRaw.code,
            sourceRaw.name,
            (sourceRaw as any).lat,
            (sourceRaw as any).lng
          )
        : liveStops[0]?.station || toStationRef("UNK");
      const destStation = destRaw
        ? toStationRef(
            destRaw.code,
            destRaw.name,
            (destRaw as any).lat,
            (destRaw as any).lng
          )
        : liveStops.at(-1)?.station || toStationRef("UNK");

      const currCode =
        d.currentLocation?.stationCode ||
        d.currentStation?.code ||
        d.lastUpdatedStation?.code ||
        d.previousHalt?.stationCode;
      const currName =
        d.currentLocation?.stationName ||
        d.currentStation?.name ||
        d.lastUpdatedStation?.name ||
        d.previousHalt?.stationName;

      const currHaltEntry = routeHalts.find((h: any) => h.stationCode === currCode);
      const nextCode = d.nextHalt?.stationCode;
      const nextHaltEntry = routeHalts.find((h: any) => h.stationCode === nextCode) || d.nextHalt;

      const completedCount = liveStops.filter((s) => s.status === "COMPLETED").length;
      const totalStops = Number(d.train?.totalHalts || liveStops.length || 0);
      const totalDistanceKm =
        typeof d.train?.distance === "number" ? Math.round(d.train.distance) : undefined;
      const distanceCoveredKm =
        typeof d.currentLocation?.distanceFromOriginKm === "number"
          ? Math.round(d.currentLocation.distanceFromOriginKm)
          : undefined;
      const progressPct =
        typeof totalDistanceKm === "number" &&
        totalDistanceKm > 0 &&
        typeof distanceCoveredKm === "number"
          ? Math.min(100, Math.max(0, Math.round((distanceCoveredKm / totalDistanceKm) * 100)))
          : totalStops > 0
          ? Math.round((completedCount / totalStops) * 100)
          : 0;

      const exceptions = Array.isArray(d.exceptions) ? d.exceptions : [];
      const cancellation = exceptions.find((e: any) =>
        String(e?.type || "").toUpperCase().includes("CANCEL")
      );
      const diversion = exceptions.find((e: any) =>
        String(e?.type || "").toUpperCase().includes("DIVERT")
      );
      const rescheduled = exceptions.find((e: any) =>
        String(e?.type || "").toUpperCase().includes("RESCHED")
      );

      let runningState = normalizeRunningState(d.status || d.runningStatus, delayMinutes);
      const journeyDate = returnedDate || date || getISTTodayDate();
      if (date && runningState === "RUNNING") {
        const window = assessJourneyDateWindow({ originDate: journeyDate });
        if (window === "FUTURE") runningState = "NOT_STARTED";
      }

      const nextDistRemaining =
        typeof d.nextHalt?.distanceRemainingKm === "number"
          ? Math.round(d.nextHalt.distanceRemainingKm)
          : typeof d.nextHalt?.distance === "number" &&
            typeof d.currentLocation?.distanceFromOriginKm === "number"
          ? Math.max(0, Math.round(d.nextHalt.distance - d.currentLocation.distanceFromOriginKm))
          : undefined;

      const nextSchArr = formatISTTime(
        nextHaltEntry?.scheduledArrival || d.nextHalt?.scheduledArrival
      );
      const nextExpArr = formatISTTime(
        nextHaltEntry?.expectedArrival ||
          d.nextHalt?.expectedArrival ||
          nextHaltEntry?.actualArrival
      );

      const result: TrainStatusResult = {
        trainNumber: clean,
        trainName: (d.trainName || d.name || d.train?.name || `Train ${clean}`).trim(),
        source: sourceStation,
        destination: destStation,
        runningState,
        delayMinutes,
        delayKnown: delayMinutes !== null,
        currentStation: currCode
          ? {
              code: currCode.toUpperCase(),
              name: toStationRef(currCode, currName).name,
              arrivalTime: currHaltEntry?.actualArrival
                ? formatISTTime(currHaltEntry.actualArrival)
                : null,
              departureTime: currHaltEntry?.actualDeparture
                ? formatISTTime(currHaltEntry.actualDeparture)
                : null,
              delayMinutes,
              platform:
                d.currentStation?.platform
                  ? String(d.currentStation.platform)
                  : currHaltEntry?.platform
                  ? String(currHaltEntry.platform)
                  : null,
              isDeparted: d.currentLocation?.status === "departed",
            }
          : null,
        previousStation: d.previousHalt
          ? toStationRef(d.previousHalt.stationCode, d.previousHalt.stationName)
          : null,
        nextStation: nextCode
          ? {
              code: nextCode.toUpperCase(),
              name: toStationRef(nextCode, d.nextHalt?.stationName).name,
              scheduledArrival: nextSchArr,
              expectedArrival: nextExpArr,
              delayMinutes:
                typeof nextHaltEntry?.delayArrival === "number"
                  ? nextHaltEntry.delayArrival
                  : delayMinutes,
              platform: nextHaltEntry?.platform
                ? String(nextHaltEntry.platform)
                : d.nextHalt?.platform
                ? String(d.nextHalt.platform)
                : null,
              distanceRemainingKm: nextDistRemaining,
            }
          : null,
        lastReportedStation: currCode
          ? {
              code: currCode.toUpperCase(),
              name: toStationRef(currCode, currName).name,
              reportedAt:
                formatISTTime(observedAtRaw) !== "--:--"
                  ? formatISTTime(observedAtRaw)
                  : "Recently",
              delayMinutes,
              status:
                d.currentLocation?.status === "departed"
                  ? "Departed"
                  : d.currentLocation?.status === "arrived"
                  ? "At Station"
                  : d.currentLocation?.description || "Last reported",
            }
          : null,
        journeyDate,
        startDate: journeyDate,
        completedStopsCount: completedCount,
        totalStopsCount: totalStops,
        progressPercentage: progressPct,
        distanceCoveredKm,
        totalDistanceKm,
        lastUpdated: observedAtRaw || "",
        observationAgeMinutes: freshnessInfo.ageMinutes,
        freshness: freshnessInfo.freshness,
        dataSource: "RailRadar API",
        isEstimatedLocation: Boolean(
          d.currentLocation && d.currentLocation.isHalt === false
        ),
        cancellationNotice: cancellation?.description || cancellation?.message || null,
        diversionNotice: diversion?.description || diversion?.message || null,
        rescheduledNotice: rescheduled?.description || rescheduled?.message || null,
        liveStops: liveStops.length > 0 ? liveStops : undefined,
      };

      if (!process.env.VITEST) {
        setCachedValue(cacheKey, result, 45_000);
        if (liveStops.length > 0) {
          const routeCacheKey = buildRailwayCacheKey({
            provider: "railradar",
            operation: "route",
            trainNumber: clean,
          });
          setCachedValue<TrainRouteResult>(
            routeCacheKey,
            {
              trainNumber: clean,
              trainName: result.trainName,
              source: sourceStation,
              destination: destStation,
              totalDistanceKm:
                totalDistanceKm || liveStops.at(-1)?.distanceKm || 0,
              totalDurationFormatted: formatMinutesDuration(d.train?.duration),
              operatingDays: capitalizeRunDays(d.train?.runDays),
              classesAvailable: [],
              stops: liveStops.map((s) => ({
                ...s,
                actualArrival: null,
                expectedArrival: null,
                actualDeparture: null,
                expectedDeparture: null,
                delayMinutes: null,
                status: "UPCOMING",
              })),
              lastUpdated: new Date().toISOString(),
              freshness: "TIMETABLE",
              dataSource: "RailRadar API",
            },
            15 * 60_000
          );
        }
      }
      return result;
    });
  }

  async getTrainRoute(trainNumber: string): Promise<TrainRouteResult> {
    const clean = trainNumber.trim();
    const cacheKey = buildRailwayCacheKey({
      provider: "railradar",
      operation: "route",
      trainNumber: clean,
    });
    if (!process.env.VITEST) {
      const cached = getCachedValue<TrainRouteResult>(cacheKey);
      if (cached) return cached;
    }

    return dedupeInFlight(cacheKey, async () => {
      const raw = await this.request<{ data?: any }>(
        `/v1/trains/${encodeURIComponent(clean)}`
      );
      const d = raw?.data;
      const tMeta = d?.train || d;
      const returnedNum = String(tMeta?.number || tMeta?.trainNumber || "");
      if (returnedNum && returnedNum !== clean) {
        throw new ProviderRequestError(
          "RailRadar returned a different train.",
          502,
          "TRAIN_IDENTITY_MISMATCH"
        );
      }

      const rawRoute = Array.isArray(d?.route)
        ? d.route
        : Array.isArray(d?.stops)
        ? d.stops
        : Array.isArray(d?.halts)
        ? d.halts
        : [];
      const haltsOnly = rawRoute.filter((s: any) => s.isHalt !== false);

      if (haltsOnly.length === 0) {
        throw new ProviderRequestError(
          "Detailed route stops unavailable.",
          502,
          "ROUTE_UNAVAILABLE"
        );
      }

      const stops: RouteStop[] = haltsOnly.map((s: any, idx: number) => {
        const stObj = s.station || s;
        const code = String(stObj.code || s.stationCode || "").toUpperCase();
        const name = stObj.name || s.stationName;
        const isFirst = idx === 0;
        const isLast = idx === haltsOnly.length - 1;
        const schArr = isFirst ? "START" : formatISTTime(s.arrival || s.scheduledArrival);
        const schDep = isLast ? "END" : formatISTTime(s.departure || s.scheduledDeparture);

        return {
          stopNumber: idx + 1,
          station: toStationRef(code, name, stObj.lat, stObj.lng),
          scheduledArrival: schArr,
          actualArrival: null,
          expectedArrival: null,
          scheduledDeparture: schDep,
          actualDeparture: null,
          expectedDeparture: null,
          delayMinutes: null,
          platform: s.platform ? String(s.platform) : null,
          distanceKm: Math.round(Number(s.distance ?? s.distanceKm ?? 0)),
          dayCount: Number(s.arrivalDay || s.departureDay || s.day || 1),
          status: "UPCOMING",
          isHalt: true,
          haltMinutes: calcHaltMinutes(schArr, schDep),
        };
      });

      const result: TrainRouteResult = {
        trainNumber: clean,
        trainName: (tMeta?.name || tMeta?.trainName || `Train ${clean}`).trim(),
        source: tMeta?.source
          ? toStationRef(
              tMeta.source.code,
              tMeta.source.name,
              tMeta.source.lat,
              tMeta.source.lng
            )
          : stops[0].station,
        destination: tMeta?.destination
          ? toStationRef(
              tMeta.destination.code,
              tMeta.destination.name,
              tMeta.destination.lat,
              tMeta.destination.lng
            )
          : stops.at(-1)!.station,
        totalDistanceKm: Math.round(
          Number(tMeta?.distance || d?.totalDistanceKm || stops.at(-1)?.distanceKm || 0)
        ),
        totalDurationFormatted:
          typeof tMeta?.duration === "number"
            ? formatMinutesDuration(tMeta.duration)
            : d?.durationFormatted || "—",
        operatingDays: capitalizeRunDays(tMeta?.runDays || d?.runningDays),
        classesAvailable: tMeta?.availableClasses || tMeta?.classes || d?.classes || [],
        stops,
        lastUpdated: new Date().toISOString(),
        freshness: "TIMETABLE",
        dataSource: "RailRadar API",
      };

      if (!process.env.VITEST) {
        setCachedValue(cacheKey, result, 15 * 60_000);
      }
      return result;
    });
  }

  async getTrainSchedule(trainNumber: string): Promise<TrainScheduleResult> {
    const route = await this.getTrainRoute(trainNumber);
    return {
      trainNumber: route.trainNumber,
      trainName: route.trainName,
      source: route.source,
      destination: route.destination,
      departureTime: route.stops[0]?.scheduledDeparture || "--:--",
      arrivalTime: route.stops.at(-1)?.scheduledArrival || "--:--",
      durationFormatted: route.totalDurationFormatted,
      runningDays: route.operatingDays,
      classes: route.classesAvailable,
      stopsCount: route.stops.length,
    };
  }

  async lookupTrain(trainNumber: string): Promise<TrainLookupResult> {
    const route = await this.getTrainRoute(trainNumber);
    return {
      trainNumber: route.trainNumber,
      trainName: route.trainName,
      source: route.source.name,
      destination: route.destination.name,
      sourceCode: route.source.code,
      destinationCode: route.destination.code,
      runningDays: route.operatingDays,
      departureTime: route.stops[0]?.scheduledDeparture,
      arrivalTime: route.stops.at(-1)?.scheduledArrival,
      durationFormatted: route.totalDurationFormatted,
    };
  }

  async searchTrain(query: string): Promise<TrainSearchResult[]> {
    const catalogMatches = searchTrainsCatalog(query, 20);
    const hasNonAscii = /[^\x00-\x7F]/.test(query);
    if (hasNonAscii || catalogMatches.length >= 3) {
      return catalogMatches;
    }

    try {
      const json = await this.request<{ data?: any[] }>(
        `/v1/trains/search?q=${encodeURIComponent(query)}`
      );
      if (Array.isArray(json.data) && json.data.length > 0) {
        const upstream: TrainSearchResult[] = json.data
          .filter((t) => /^\d{5}$/.test(String(t.number || t.trainNumber || "")))
          .slice(0, 15)
          .map((t) => ({
            trainNumber: String(t.number || t.trainNumber),
            trainName: String(t.name || t.trainName),
            source: toStationRef(t.source, t.sourceName),
            destination: toStationRef(t.dest, t.destName || t.destination),
            type: t.type || undefined,
            runningDays: capitalizeRunDays(t.runDays),
          }));
        return [
          ...upstream,
          ...catalogMatches.filter(
            (c) => !upstream.some((u) => u.trainNumber === c.trainNumber)
          ),
        ].slice(0, 20);
      }
    } catch {
      // Fall back to CC0 catalog search
    }
    return catalogMatches;
  }

  async searchStation(query: string): Promise<StationSearchResult[]> {
    const hasNonAscii = /[^\x00-\x7F]/.test(query);
    if (!hasNonAscii) {
      try {
        const json = await this.request<{ data?: any[] }>(
          `/v1/lookup/search/stations?q=${encodeURIComponent(query)}`
        );
        if (Array.isArray(json.data) && json.data.length > 0) {
          return json.data.slice(0, 15).map((s) => toStationRef(s.code, s.name, s.lat, s.lng));
        }
      } catch {
        // Fall back to verified CC0 station catalog
      }
    }
    return searchStationsCatalog(query, 20);
  }

  async getStationBoard(stationCode: string): Promise<StationBoardResult> {
    const clean = stationCode.trim().toUpperCase();
    const cacheKey = buildRailwayCacheKey({
      provider: "railradar",
      operation: "station_board",
      extra: clean,
    });
    if (!process.env.VITEST) {
      const cached = getCachedValue<StationBoardResult>(cacheKey);
      if (cached) return cached;
    }

    return dedupeInFlight(cacheKey, async () => {
      const raw = await this.request<{ data?: any }>(
        `/v1/stations/${encodeURIComponent(clean)}/live`
      );
      const list = Array.isArray(raw.data?.trains) ? raw.data.trains : [];

      const trains: LiveStationTrainItem[] = [];
      for (const item of list) {
        const tr = item.train || item;
        const stop = item.stop || item;
        const live = item.live || {};
        const delay = typeof live.delayMinutes === "number" ? live.delayMinutes : null;

        if (stop.arrival) {
          trains.push({
            trainNumber: String(tr.number || tr.trainNumber || ""),
            trainName: String(tr.name || tr.trainName || ""),
            origin: toStationRef(tr.source),
            destination: toStationRef(tr.destination),
            scheduledTime: formatISTTime(stop.arrival),
            expectedTime: formatISTTime(live.expectedArrivalTime || stop.arrival),
            delayMinutes: delay,
            platform: stop.platform ? String(stop.platform) : null,
            type: "ARRIVAL",
            status: delay === null ? "SCHEDULED" : delay > 5 ? "DELAYED" : "ON_TIME",
          });
        }

        if (stop.departure) {
          trains.push({
            trainNumber: String(tr.number || tr.trainNumber || ""),
            trainName: String(tr.name || tr.trainName || ""),
            origin: toStationRef(tr.source),
            destination: toStationRef(tr.destination),
            scheduledTime: formatISTTime(stop.departure),
            expectedTime: formatISTTime(live.expectedDepartureTime || stop.departure),
            delayMinutes: delay,
            platform: stop.platform ? String(stop.platform) : null,
            type: "DEPARTURE",
            status: delay === null ? "SCHEDULED" : delay > 5 ? "DELAYED" : "ON_TIME",
          });
        }
      }

      const result: StationBoardResult = {
        station: toStationRef(
          clean,
          raw.data?.station?.name,
          raw.data?.station?.lat,
          raw.data?.station?.lng
        ),
        timeWindowHours: Number(raw.data?.window?.hoursAhead || 4),
        trains,
        lastUpdated: new Date().toISOString(),
        freshness: "LIVE",
        dataSource: "RailRadar API",
      };

      if (!process.env.VITEST) {
        setCachedValue(cacheKey, result, 30_000);
      }
      return result;
    });
  }

  async getTrainsBetweenStations(
    from: string,
    to: string,
    date?: string
  ): Promise<TrainsBetweenResult[]> {
    const cleanFrom = from.trim().toUpperCase();
    const cleanTo = to.trim().toUpperCase();
    const qs = date ? `?date=${encodeURIComponent(date)}` : "";
    const raw = await this.request<{ data?: { trains?: any[] } }>(
      `/v1/trains/between/${encodeURIComponent(cleanFrom)}/${encodeURIComponent(cleanTo)}${qs}`
    );
    const trains = Array.isArray(raw.data?.trains) ? raw.data.trains : [];

    return trains.map((item: any) => {
      const tr = item.train || item;
      const fromInfo = item.from || {};
      const toInfo = item.to || {};
      return {
        trainNumber: String(tr.number || item.number || item.trainNumber || ""),
        trainName: String(tr.name || item.name || item.trainName || ""),
        source: toStationRef(fromInfo.code || cleanFrom, fromInfo.name),
        destination: toStationRef(toInfo.code || cleanTo, toInfo.name),
        fromStationCode: cleanFrom,
        toStationCode: cleanTo,
        fromDepartureTime: formatISTTime(fromInfo.departure || item.departureTime),
        toArrivalTime: formatISTTime(toInfo.arrival || item.arrivalTime),
        durationFormatted:
          typeof item.duration === "number"
            ? formatMinutesDuration(item.duration)
            : item.durationFormatted || "—",
        runningDays: capitalizeRunDays(tr.runDays || item.runningDays),
        classes: Array.isArray(tr.classes) ? tr.classes : [],
        type: tr.type || item.type,
        freshness: "TIMETABLE",
      };
    });
  }

  async getPnrStatus(pnr: string): Promise<PnrStatusResult> {
    const clean = pnr.trim();
    const raw = await this.request<{ data?: any }>(`/v1/pnr/${encodeURIComponent(clean)}`);
    const d = raw.data;
    if (!d) {
      throw new ProviderRequestError("PNR record not found.", 404, "PNR_NOT_FOUND");
    }

    return {
      pnr: clean,
      trainNumber: String(d.trainNumber || ""),
      trainName: String(d.trainName || ""),
      journeyDate: String(d.journeyDate || ""),
      boardingPoint: toStationRef(d.boardingStation?.code || d.from, d.boardingStation?.name),
      destinationStation: toStationRef(
        d.destinationStation?.code || d.to,
        d.destinationStation?.name
      ),
      journeyClass: String(d.journeyClass || d.class || ""),
      chartStatus: String(d.chartStatus || "Charting status unknown"),
      passengers: Array.isArray(d.passengers)
        ? d.passengers.map((p: any, i: number) => ({
            passengerNumber: i + 1,
            bookingStatus: String(p.bookingStatus || p.booking || "—"),
            currentStatus: String(p.currentStatus || p.current || "—"),
            coach: p.coach || null,
            berth: p.berth || null,
          }))
        : [],
      lastUpdated: new Date().toISOString(),
      dataSource: "RailRadar API",
      freshness: "LIVE",
    };
  }

  async getHealth() {
    if (!this.apiKey) {
      return { status: "UNCONFIGURED", provider: this.name, configured: false, latencyMs: 0 };
    }
    const start = Date.now();
    try {
      await this.request<unknown>("/v1/lookup/trains/types");
      return {
        status: "OPERATIONAL",
        provider: this.name,
        configured: true,
        latencyMs: Date.now() - start,
      };
    } catch {
      return {
        status: "DEGRADED",
        provider: this.name,
        configured: true,
        latencyMs: Date.now() - start,
      };
    }
  }
}
