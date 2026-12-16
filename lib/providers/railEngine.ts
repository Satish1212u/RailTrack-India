import { z } from "zod";
import {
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

interface RailEngineConfig {
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
}

const railEngineStatusEnvelopeSchema = z.object({
  status: z.string().optional(),
  data: z
    .object({
      trainNumber: z.union([z.string(), z.number()]),
      trainName: z.string(),
      journeyDate: z.string().optional(),
      status: z.string().optional(),
      state: z.string().optional(),
      runningState: z.string().optional(),
      delayMinutes: z.union([z.number(), z.string()]).nullable().optional(),
      delay: z
        .union([
          z.number(),
          z.object({ minutes: z.number().nullable().optional() }).passthrough(),
        ])
        .nullable()
        .optional(),
      origin: z.object({ code: z.string().optional(), name: z.string().optional() }).optional(),
      source: z.object({ code: z.string().optional(), name: z.string().optional() }).optional(),
      sourceCode: z.string().optional(),
      sourceName: z.string().optional(),
      destination: z.object({ code: z.string().optional(), name: z.string().optional() }).optional(),
      destinationCode: z.string().optional(),
      destinationName: z.string().optional(),
      observedAt: z.string().nullable().optional(),
      lastUpdated: z.string().nullable().optional(),
      freshness: z
        .object({
          observedAt: z.string().nullable().optional(),
          state: z.string().optional(),
        })
        .optional(),
      position: z
        .object({
          observedAt: z.string().nullable().optional(),
          stationCode: z.string().optional(),
        })
        .optional(),
      currentStation: z
        .object({
          code: z.string().optional(),
          name: z.string().optional(),
          departureTime: z.string().nullable().optional(),
          platform: z.union([z.string(), z.number()]).nullable().optional(),
          isDeparted: z.boolean().optional(),
        })
        .nullable()
        .optional(),
      previousStation: z
        .object({ code: z.string().optional(), name: z.string().optional() })
        .nullable()
        .optional(),
      nextStation: z
        .object({
          code: z.string().optional(),
          name: z.string().optional(),
          scheduledArrival: z.string().nullable().optional(),
          expectedArrival: z.string().nullable().optional(),
          distanceRemainingKm: z.number().optional(),
        })
        .nullable()
        .optional(),
      eta: z
        .object({
          stationCode: z.string().optional(),
          value: z.string().nullable().optional(),
          source: z.string().optional(),
        })
        .nullable()
        .optional(),
      routeProgress: z
        .object({
          completedStops: z.number().optional(),
          totalStops: z.number().optional(),
          percent: z.number().optional(),
        })
        .optional(),
      completedStopsCount: z.number().optional(),
      totalStopsCount: z.number().optional(),
      progressPercentage: z.number().optional(),
      distanceCoveredKm: z.number().optional(),
      totalDistanceKm: z.number().optional(),
      isEstimatedLocation: z.boolean().optional(),
      cancellationNotice: z.string().nullable().optional(),
      diversionNotice: z.string().nullable().optional(),
      rescheduledNotice: z.string().nullable().optional(),
    })
    .passthrough(),
  error: z.object({ code: z.string().optional(), message: z.string().optional() }).optional(),
});

function parseDelayMinutes(data: Record<string, any>): number | null {
  if (typeof data.delayMinutes === "number" && Number.isFinite(data.delayMinutes)) {
    return data.delayMinutes;
  }
  if (typeof data.delay?.minutes === "number" && Number.isFinite(data.delay.minutes)) {
    return data.delay.minutes;
  }
  if (typeof data.delay === "number" && Number.isFinite(data.delay)) {
    return data.delay;
  }
  if (
    typeof data.delayMinutes === "string" &&
    data.delayMinutes.trim() !== "" &&
    Number.isFinite(Number(data.delayMinutes))
  ) {
    return Number(data.delayMinutes);
  }
  return null;
}

function enrichStation(code?: string, name?: string): StationReference {
  const cleanCode = (code || "UNKNOWN").trim().toUpperCase();
  const cat = getStationFromCatalog(cleanCode);
  return {
    code: cleanCode,
    name: name?.trim() || cat?.name || cleanCode,
    state: cat?.state,
    zone: cat?.zone,
    coordinates: cat?.coordinates,
  };
}

export class RailEngineProvider implements RailwayProvider {
  name = "RailEngine API (Third-party)";
  private baseUrl: string;
  private apiKey: string;
  private timeoutMs: number;

  constructor(config?: RailEngineConfig) {
    let url =
      config?.baseUrl ||
      process.env.RAILWAY_API_BASE_URL ||
      "https://railway-engine.apkscope.workers.dev";

    if (url.includes("railengine.vercel.app")) {
      url = "https://railway-engine.apkscope.workers.dev";
    }

    this.baseUrl = url.replace(/\/$/, "");
    this.apiKey = (config?.apiKey ?? process.env.RAILWAY_API_KEY ?? "").trim();
    this.timeoutMs =
      config?.timeoutMs || Number(process.env.RAILWAY_API_TIMEOUT_MS) || 8000;
  }

  private async fetchWithTimeout<T>(endpoint: string): Promise<T> {
    if (!this.apiKey) {
      throw new ProviderRequestError(
        "Railway Engine API key is not configured on the server.",
        503,
        "CREDENTIALS_REQUIRED"
      );
    }

    const parsed = await fetchProviderJson<any>({
      providerName: this.name,
      url: `${this.baseUrl}${endpoint}`,
      headers: {
        "x-api-key": this.apiKey,
      },
      timeoutMs: this.timeoutMs,
      maxRetries: process.env.VITEST ? 0 : 2,
    });

    if (
      parsed?.status === "TRAIN_NOT_FOUND" ||
      parsed?.error?.code === "TRAIN_NOT_FOUND"
    ) {
      throw new ProviderRequestError(
        "No running record for this service. Check the train number and departure date.",
        404,
        "TRAIN_NOT_FOUND"
      );
    }

    if (parsed?.error?.code) {
      throw new ProviderRequestError("Invalid railway response", 502, parsed.error.code);
    }

    return parsed as T;
  }

  async lookupTrain(trainNumber: string): Promise<TrainLookupResult> {
    const cleanNumber = trainNumber.trim();
    const statusJson = await this.fetchWithTimeout<{
      status?: string;
      data?: Record<string, any>;
    }>(`/v1/train/${encodeURIComponent(cleanNumber)}/status`);

    const trainData = statusJson?.data;
    if (!trainData) {
      throw new ProviderRequestError(
        "No running record for this service. Check the train number and departure date.",
        404,
        "TRAIN_NOT_FOUND"
      );
    }

    if (String(trainData.trainNumber) !== cleanNumber || !trainData.trainName) {
      throw new ProviderRequestError(
        "Train identity could not be verified",
        502,
        "TRAIN_IDENTITY_MISMATCH"
      );
    }

    return {
      trainNumber: String(trainData.trainNumber),
      trainName: String(trainData.trainName),
      source: trainData.origin?.name || trainData.origin?.code || "Origin",
      destination:
        trainData.destination?.name || trainData.destination?.code || "Destination",
      sourceCode: trainData.origin?.code,
      destinationCode: trainData.destination?.code,
    };
  }

  async getTrainStatus(
    trainNumber: string,
    date?: string
  ): Promise<TrainStatusResult> {
    const cleanNumber = trainNumber.trim();
    const cacheKey = buildRailwayCacheKey({
      provider: "railengine",
      operation: "status",
      trainNumber: cleanNumber,
      journeyDate: date,
    });

    if (!process.env.VITEST) {
      const cached = getCachedValue<TrainStatusResult>(cacheKey);
      if (cached) return cached;
    }

    return dedupeInFlight(cacheKey, async () => {
      const formattedDate = date ? `?date=${encodeURIComponent(date)}` : "";
      const rawJson = await this.fetchWithTimeout<unknown>(
        `/v1/train/${encodeURIComponent(cleanNumber)}/status${formattedDate}`
      );

      const validated = railEngineStatusEnvelopeSchema.safeParse(rawJson);
      if (!validated.success) {
        throw new ProviderRequestError(
          "Provider returned a different train, date or incomplete status.",
          502,
          "INVALID_UPSTREAM_RESPONSE"
        );
      }

      const data = validated.data.data as Record<string, any>;
      if (
        String(data.trainNumber) !== cleanNumber ||
        !data.trainName ||
        (date && data.journeyDate && data.journeyDate !== date) ||
        !(data.status || data.state || data.runningState)
      ) {
        throw new ProviderRequestError(
          "Provider returned a different train, date or incomplete status.",
          502,
          "INVALID_UPSTREAM_RESPONSE"
        );
      }

      const timestamp =
        data.freshness?.observedAt ||
        data.position?.observedAt ||
        data.observedAt ||
        data.lastUpdated ||
        "";

      const freshnessInfo = computeObservationFreshness(
        timestamp || null,
        data.freshness?.state
      );

      const sourceCode =
        data.origin?.code || data.source?.code || data.sourceCode || "UNKNOWN";
      const sourceName =
        data.origin?.name || data.source?.name || data.sourceName;
      const destCode = data.destination?.code || data.destinationCode || "UNKNOWN";
      const destName = data.destination?.name || data.destinationName;

      const etaTime = formatISTTime(data.eta?.value);
      const observedTime = formatISTTime(data.position?.observedAt || data.observedAt);
      const delayMinutes = parseDelayMinutes(data);

      const currCode = data.currentStation?.code || data.position?.stationCode;
      const currRef = currCode
        ? enrichStation(currCode, data.currentStation?.name)
        : null;
      const nextCode = data.nextStation?.code || data.eta?.stationCode;
      const nextRef = nextCode
        ? enrichStation(nextCode, data.nextStation?.name)
        : null;
      const prevCode = data.previousStation?.code;

      let runningState = (data.status ||
        data.state ||
        data.runningState ||
        "RUNNING") as TrainRunningState;

      const resolvedDate = data.journeyDate || date || getISTTodayDate();
      if (date && runningState === "RUNNING") {
        const window = assessJourneyDateWindow({ originDate: resolvedDate });
        if (window === "FUTURE") runningState = "NOT_STARTED";
      }

      const result: TrainStatusResult = {
        trainNumber: String(data.trainNumber),
        trainName: String(data.trainName),
        source: enrichStation(sourceCode, sourceName),
        destination: enrichStation(destCode, destName),
        runningState,
        delayMinutes,
        delayKnown: delayMinutes !== null,
        currentStation: currRef
          ? {
              code: currRef.code,
              name: currRef.name,
              departureTime: data.currentStation?.departureTime
                ? formatISTTime(data.currentStation.departureTime)
                : null,
              delayMinutes,
              platform: data.currentStation?.platform
                ? String(data.currentStation.platform)
                : null,
              isDeparted: data.currentStation?.isDeparted === true,
            }
          : null,
        previousStation: prevCode
          ? enrichStation(prevCode, data.previousStation?.name)
          : null,
        nextStation: nextRef
          ? {
              code: nextRef.code,
              name: nextRef.name,
              scheduledArrival:
                formatISTTime(data.nextStation?.scheduledArrival) !== "--:--"
                  ? formatISTTime(data.nextStation?.scheduledArrival)
                  : data.eta?.source === "SCHEDULED"
                  ? etaTime
                  : "--:--",
              expectedArrival:
                etaTime !== "--:--" && data.eta?.source !== "SCHEDULED"
                  ? etaTime
                  : formatISTTime(data.nextStation?.expectedArrival),
              delayMinutes,
              distanceRemainingKm: data.nextStation?.distanceRemainingKm,
            }
          : null,
        lastReportedStation: currRef
          ? {
              code: currRef.code,
              name: currRef.name,
              reportedAt: observedTime !== "--:--" ? observedTime : "Recently",
              delayMinutes,
              status:
                runningState === "NOT_STARTED" ? "Not started" : "Last reported",
            }
          : null,
        journeyDate: resolvedDate,
        startDate: resolvedDate,
        completedStopsCount: Number(
          data.routeProgress?.completedStops || data.completedStopsCount || 0
        ),
        totalStopsCount: Number(
          data.routeProgress?.totalStops || data.totalStopsCount || 0
        ),
        progressPercentage: Number(
          data.routeProgress?.percent || data.progressPercentage || 0
        ),
        distanceCoveredKm: data.distanceCoveredKm,
        totalDistanceKm: data.totalDistanceKm,
        lastUpdated: timestamp,
        observationAgeMinutes: freshnessInfo.ageMinutes,
        freshness: freshnessInfo.freshness,
        dataSource: "Railway Engine",
        isEstimatedLocation: Boolean(data.isEstimatedLocation ?? !currCode),
        cancellationNotice: data.cancellationNotice || null,
        diversionNotice: data.diversionNotice || null,
        rescheduledNotice: data.rescheduledNotice || null,
      };

      if (!process.env.VITEST) {
        setCachedValue(cacheKey, result, 25_000);
      }
      return result;
    });
  }

  async getTrainRoute(trainNumber: string): Promise<TrainRouteResult> {
    const cleanNumber = trainNumber.trim();
    const cacheKey = buildRailwayCacheKey({
      provider: "railengine",
      operation: "route",
      trainNumber: cleanNumber,
    });
    if (!process.env.VITEST) {
      const cached = getCachedValue<TrainRouteResult>(cacheKey);
      if (cached) return cached;
    }

    const { data } = await this.fetchWithTimeout<{ data: any }>(
      `/v1/train/${encodeURIComponent(cleanNumber)}/route`
    );

    if (
      String(data?.trainNumber) !== cleanNumber ||
      !Array.isArray(data?.stops) ||
      !data.stops.length ||
      !data.stops.every(
        (stop: any) =>
          stop?.station?.code &&
          stop.station.name &&
          (typeof stop.scheduledArrival === "string" || stop.stopNumber === 1) &&
          (typeof stop.scheduledDeparture === "string" ||
            stop.stopNumber === data.stops.length)
      )
    ) {
      throw new ProviderRequestError(
        "Detailed route unavailable",
        502,
        "ROUTE_UNAVAILABLE"
      );
    }

    const stops: RouteStop[] = data.stops.map((stop: any, idx: number) => ({
      ...stop,
      station: enrichStation(stop.station.code, stop.station.name),
      scheduledArrival: idx === 0 ? "START" : formatISTTime(stop.scheduledArrival),
      scheduledDeparture:
        idx === data.stops.length - 1 ? "END" : formatISTTime(stop.scheduledDeparture),
      delayMinutes:
        typeof stop.delayMinutes === "number" ? stop.delayMinutes : null,
    }));

    const result: TrainRouteResult = {
      trainNumber: cleanNumber,
      trainName: data.trainName || cleanNumber,
      source: stops[0].station,
      destination: stops.at(-1)!.station,
      totalDistanceKm: Number(
        data.totalDistanceKm || stops.at(-1)?.distanceKm || 0
      ),
      totalDurationFormatted: data.totalDurationFormatted || "—",
      operatingDays: data.operatingDays || [],
      classesAvailable: data.classesAvailable || [],
      stops,
      lastUpdated: data.lastUpdated || "",
      freshness: "TIMETABLE",
      dataSource: "Railway Engine",
    };

    if (!process.env.VITEST) {
      setCachedValue(cacheKey, result, 15 * 60_000);
    }
    return result;
  }

  async getTrainSchedule(trainNumber: string): Promise<TrainScheduleResult> {
    const clean = trainNumber.trim();
    const json = await this.fetchWithTimeout<{ data: Record<string, any> }>(
      `/v1/train/${encodeURIComponent(clean)}/schedule`
    );
    const data = json.data;
    return {
      trainNumber: String(data.trainNumber || clean),
      trainName: String(data.trainName || `Train ${clean}`),
      source: data.source || data.origin,
      destination: data.destination,
      departureTime: data.departureTime || "--:--",
      arrivalTime: data.arrivalTime || "--:--",
      durationFormatted: data.durationFormatted || "—",
      runningDays: data.runningDays || [],
      classes: data.classes || [],
      stopsCount: Number(data.stopsCount || 0),
    };
  }

  async searchTrain(query: string): Promise<TrainSearchResult[]> {
    const catalogMatches = searchTrainsCatalog(query, 20);
    try {
      const json = await this.fetchWithTimeout<{ data: any[] }>(
        `/v1/trains/search?q=${encodeURIComponent(query)}`
      );
      if (!Array.isArray(json.data)) return catalogMatches;
      const station = (v: any) =>
        enrichStation(v?.code || "", typeof v === "string" ? v : v?.name);
      const upstream = json.data
        .filter((t) => /^\d{5}$/.test(String(t?.trainNumber)) && typeof t.trainName === "string")
        .map((t) => ({
          trainNumber: String(t.trainNumber),
          trainName: t.trainName,
          source: station(t.source || t.origin),
          destination: station(t.destination),
        }));
      return [
        ...upstream,
        ...catalogMatches.filter(
          (c) => !upstream.some((u) => u.trainNumber === c.trainNumber)
        ),
      ].slice(0, 20);
    } catch (error) {
      if (catalogMatches.length > 0) return catalogMatches;
      throw error;
    }
  }

  async searchStation(query: string): Promise<StationSearchResult[]> {
    try {
      const json = await this.fetchWithTimeout<{ data: StationSearchResult[] }>(
        `/v1/stations/search?q=${encodeURIComponent(query)}`
      );
      if (Array.isArray(json.data) && json.data.length > 0) {
        return json.data.map((s) => enrichStation(s.code, s.name));
      }
    } catch {
      // Fall back to CC0 station catalog for static station lookup
    }
    return searchStationsCatalog(query, 20);
  }

  async getStationBoard(_stationCode: string): Promise<StationBoardResult> {
    throw new ProviderRequestError(
      "Station boards are unavailable on this feed. Use NTES for live arrivals.",
      503,
      "ENDPOINT_UNSUPPORTED"
    );
  }

  async getTrainsBetweenStations(
    _from: string,
    _to: string,
    _date?: string
  ): Promise<TrainsBetweenResult[]> {
    throw new ProviderRequestError(
      "This feed does not support live corridor search. Showing scheduled catalog matches when available.",
      503,
      "ENDPOINT_UNSUPPORTED"
    );
  }

  async getPnrStatus(pnr: string): Promise<PnrStatusResult> {
    const clean = pnr.trim();
    const json = await this.fetchWithTimeout<{ data: any }>(
      `/v1/pnr/${encodeURIComponent(clean)}`
    );
    const d = json.data;
    if (!d) {
      throw new ProviderRequestError("PNR record not found.", 404, "PNR_NOT_FOUND");
    }
    return {
      pnr: clean,
      trainNumber: String(d.trainNumber || ""),
      trainName: String(d.trainName || ""),
      journeyDate: String(d.journeyDate || ""),
      boardingPoint: enrichStation(d.boardingPoint?.code || d.from),
      destinationStation: enrichStation(d.destinationStation?.code || d.to),
      journeyClass: String(d.class || d.journeyClass || ""),
      chartStatus: String(d.chartStatus || "Unknown"),
      passengers: Array.isArray(d.passengers) ? d.passengers : [],
      lastUpdated: new Date().toISOString(),
      dataSource: "Railway Engine",
      freshness: "LIVE",
    };
  }

  async getHealth() {
    if (!this.apiKey) {
      return {
        status: "UNCONFIGURED",
        provider: this.name,
        configured: false,
        latencyMs: 0,
      };
    }
    const start = Date.now();
    try {
      const json = await this.fetchWithTimeout<{ status: string }>("/v1/health");
      return {
        status:
          json?.status === "SUCCESS" || json?.status === "OPERATIONAL"
            ? "OPERATIONAL"
            : json?.status || "OPERATIONAL",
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
