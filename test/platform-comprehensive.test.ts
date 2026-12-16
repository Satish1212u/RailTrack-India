import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  searchStationsCatalog,
  searchTrainsCatalog,
  findTrainsBetweenInCatalog,
  resolveStationCode,
} from "@/lib/search/catalogSearch";
import {
  assessJourneyDateWindow,
  computeObservationFreshness,
  computeOriginDateFromBoarding,
  formatISTTime,
  getISTDateOffset,
  getISTTodayDate,
  parseCalendarDate,
} from "@/lib/time/ist";
import { formatDelay } from "@/lib/utils";
import { CatalogRailwayProvider } from "@/lib/providers/catalogProvider";
import { RailRadarProvider } from "@/lib/providers/railRadar";
import { RailEngineProvider } from "@/lib/providers/railEngine";
import { MockRailwayProvider } from "@/lib/providers/mockRailway";
import { detectIntent } from "@/lib/ai/intentDetector";
import { processAgentMessage } from "@/lib/ai/agentService";
import { GET as getHealthRoute } from "@/app/api/health/route";
import { GET as getPnrRoute } from "@/app/api/pnr/route";
import { resetRailwayProvider } from "@/lib/providers";

afterEach(() => {
  vi.unstubAllGlobals();
  process.env.RAILWAY_PROVIDER = "mock";
  resetRailwayProvider();
});

describe("Comprehensive Railway Catalog & Search Engine", () => {
  const priorityTrains = [
    ["12566", "NDLS", "DBG"],
    ["12565", "DBG", "NDLS"],
    ["15557", "DBG", "ANVT"],
    ["15565", "LLP", "NDLS"],
    ["12951", "MMCT", "NDLS"],
    ["12952", "NDLS", "MMCT"],
    ["12002", "NDLS", "RKMP"],
    ["22436", "NDLS", "BSB"],
    ["12301", "HWH", "NDLS"],
    ["12996", "AII", "BDTS"],
    ["12626", "NDLS", "TVC"],
    ["12309", "RJPB", "NDLS"],
    ["12310", "NDLS", "RJPB"],
    ["12273", "HWH", "NDLS"],
    ["12274", "NDLS", "HWH"],
  ] as const;

  it.each(priorityTrains)(
    "resolves train %s (%s -> %s) in catalog",
    (num, src, dest) => {
      const results = searchTrainsCatalog(num, 5);
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results[0].trainNumber).toBe(num);
      expect(results[0].source.code).toBe(src);
      expect(results[0].destination.code).toBe(dest);
    }
  );

  it("matches Train 12566 via English, abbreviated, Hindi, partial number, and typo queries", () => {
    expect(searchTrainsCatalog("12566")[0].trainNumber).toBe("12566");
    expect(searchTrainsCatalog("Bihar Sampark Kranti")[0].trainNumber).toBe("12566");
    expect(searchTrainsCatalog("Bihar S Kranti")[0].trainNumber).toBe("12566");
    expect(searchTrainsCatalog("बिहार संपर्क क्रांति")[0].trainNumber).toBe("12566");
    expect(searchTrainsCatalog("Bihr Smprk Krnti")[0].trainNumber).toBe("12566");
    expect(searchTrainsCatalog("1256").some((t) => t.trainNumber === "12566")).toBe(true);
  });

  it("searches stations by code, English name, and Hindi name", () => {
    expect(searchStationsCatalog("NDLS")[0].code).toBe("NDLS");
    expect(searchStationsCatalog("Darbhanga")[0].code).toBe("DBG");
    expect(searchStationsCatalog("दरभंगा")[0].code).toBe("DBG");
    expect(resolveStationCode("नई दिल्ली")).toBe("NDLS");
  });

  it("finds trains between New Delhi (NDLS) and Darbhanga (DBG)", () => {
    const trains = findTrainsBetweenInCatalog("NDLS", "DBG");
    expect(trains.some((t) => t.trainNumber === "12566")).toBe(true);
  });
});

describe("IST Timezone & Journey Date Engine", () => {
  it("validates calendar dates strictly and computes IST offsets", () => {
    expect(parseCalendarDate("2026-02-29")).toBeNull();
    expect(parseCalendarDate("2028-02-29")).toEqual({ year: 2028, month: 2, day: 29 });
    const today = getISTTodayDate();
    expect(getISTDateOffset(0)).toBe(today);
    expect(getISTDateOffset(-1)).not.toBe(today);
    expect(getISTDateOffset(1)).not.toBe(today);
  });

  it("computes train origin date from Day 2+ passenger boarding date", () => {
    expect(computeOriginDateFromBoarding("2026-12-16", 1)).toBe("2026-12-16");
    expect(computeOriginDateFromBoarding("2026-12-16", 2)).toBe("2026-12-15");
    expect(computeOriginDateFromBoarding("2026-12-01", 3)).toBe("2026-11-29");
  });

  it("formats UTC ISO timestamps in Asia/Kolkata IST", () => {
    expect(formatISTTime("2026-12-16T07:15:00Z")).toBe("12:45");
    expect(formatISTTime(null)).toBe("--:--");
  });

  it("prevents future and old completed journeys from appearing as running", async () => {
    const futureDate = getISTDateOffset(3);
    const pastDate = getISTDateOffset(-5);
    expect(
      assessJourneyDateWindow({
        originDate: futureDate,
        departureHHmm: "12:45",
        durationFormatted: "20h 50m",
      })
    ).toBe("FUTURE");
    expect(
      assessJourneyDateWindow({
        originDate: pastDate,
        departureHHmm: "12:45",
        durationFormatted: "20h 50m",
      })
    ).toBe("COMPLETED");

    const mock = new MockRailwayProvider();
    const futureStatus = await mock.getTrainStatus("12566", futureDate);
    expect(futureStatus.runningState).toBe("NOT_STARTED");
    const pastStatus = await mock.getTrainStatus("12566", pastDate);
    expect(pastStatus.runningState).toBe("COMPLETED");
  });

  it("marks stale observations as CACHED", () => {
    const now = new Date("2026-12-16T10:00:00Z");
    expect(
      computeObservationFreshness("2026-12-16T09:56:00Z", "LIVE", now).freshness
    ).toBe("LIVE");
    expect(
      computeObservationFreshness("2026-12-16T09:40:00Z", "LIVE", now).freshness
    ).toBe("CACHED");
  });
});

describe("Provider Adapters, Error Handling & Honesty", () => {
  it("CatalogRailwayProvider refuses to fabricate live status when credentials are missing", async () => {
    const catalog = new CatalogRailwayProvider();
    await expect(catalog.getTrainStatus("12566")).rejects.toMatchObject({
      status: 503,
      code: "CREDENTIALS_REQUIRED",
    });
    const route = await catalog.getTrainRoute("12566");
    expect(route.freshness).toBe("TIMETABLE");
    expect(route.stops[0].station.code).toBe("NDLS");
    expect(route.stops.at(-1)?.station.code).toBe("DBG");
    expect(route.stops[0].delayMinutes).toBeNull();
  });

  it("RailRadarProvider validates train identity, date, delay nullability, and 429 errors", async () => {
    const radar = new RailRadarProvider({ apiKey: "rg_test_only" });

    // Null delay should never coerce to 0
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          success: true,
          data: {
            trainNumber: "12566",
            trainName: "BIHAR S KRANTI",
            journeyDate: "2026-12-16",
            status: "RUNNING",
            runningDelayMinutes: null,
            currentStation: { code: "CNB", name: "Kanpur Central" },
            updatedAt: new Date().toISOString(),
          },
        })
      )
    );
    const res = await radar.getTrainStatus("12566", "2026-12-16");
    expect(res.delayMinutes).toBeNull();
    expect(res.delayKnown).toBe(false);
    expect(formatDelay(res.delayMinutes).text).toBe("Delay unavailable");

    // Wrong train identity rejected with 502
    await expect(radar.getTrainStatus("12951", "2026-12-16")).rejects.toMatchObject({
      status: 502,
    });

    // Rate limit 429 surfaced honestly
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: { code: "RATE_LIMITED" } }, { status: 429 }))
    );
    await expect(radar.getTrainStatus("12566")).rejects.toMatchObject({ status: 429 });
  });

  it("RailEngineProvider preserves null delay when delayMinutes is omitted", async () => {
    const engine = new RailEngineProvider({ apiKey: "re_test_only" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: {
            trainNumber: "12566",
            trainName: "BIHAR S KRANTI",
            journeyDate: "2026-12-16",
            status: "RUNNING",
            observedAt: new Date().toISOString(),
            currentStation: { code: "CNB", name: "Kanpur Central" },
          },
        })
      )
    );
    const status = await engine.getTrainStatus("12566", "2026-12-16");
    expect(status.delayMinutes).toBeNull();
    expect(status.delayKnown).toBe(false);
  });
});

describe("Hinglish AI Assistant & New API Endpoints", () => {
  it("detects natural Hinglish railway queries accurately", () => {
    const q1 = detectIntent("12566 abhi kaha hai?");
    expect(q1.intent).toBe("TRAIN_LIVE_STATUS");
    expect(q1.entities.trainNumber).toBe("12566");

    const q2 = detectIntent("Bihar Sampark Kranti kitni late hai?");
    expect(q2.intent).toBe("DELAY_ANALYSIS");
    expect(q2.entities.trainNumber).toBe("12566");

    const q3 = detectIntent("Kanpur kab pahuchegi?", "12566");
    expect(q3.intent).toBe("STATION_ETA");
    expect(q3.entities.trainNumber).toBe("12566");
    expect(q3.entities.stationCode).toBe("CNB");

    const q4 = detectIntent("Delhi se Darbhanga jane wali train batao.");
    expect(q4.intent).toBe("BETWEEN_STATIONS");
    expect(q4.entities.sourceStation).toBe("NDLS");
    expect(q4.entities.destinationStation).toBe("DBG");
  });

  it("AI Assistant answers Hinglish between-stations and never fabricates live status without credentials", async () => {
    delete process.env.RAILWAY_PROVIDER;
    delete process.env.RAILRADAR_API_KEY;
    delete process.env.RAILWAY_API_KEY;
    resetRailwayProvider();

    const betweenRes = await processAgentMessage({
      message: "Delhi se Darbhanga jane wali train batao.",
    });
    expect(betweenRes.intent).toBe("BETWEEN_STATIONS");
    expect(betweenRes.content).toContain("12566");

    const statusRes = await processAgentMessage({
      message: "12566 abhi kaha hai?",
    });
    expect(statusRes.content).toContain("Scheduled Timetable Only");
    expect(statusRes.content).toContain("12566");
  });

  it("exposes /api/health and /api/pnr with proper validation", async () => {
    const healthRes = await getHealthRoute();
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.success).toBe(true);
    expect(healthJson.data.istTime).toContain("IST");

    const badPnrReq = new NextRequest("http://localhost:3000/api/pnr?pnr=123");
    const badPnrRes = await getPnrRoute(badPnrReq);
    expect(badPnrRes.status).toBe(400);

    const pnrReq = new NextRequest("http://localhost:3000/api/pnr?pnr=1234567890");
    const pnrRes = await getPnrRoute(pnrReq);
    expect(pnrRes.status).toBe(503);
  });
});
