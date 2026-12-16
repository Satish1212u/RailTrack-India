import { describe, it, expect } from "vitest";
import { MockRailwayProvider } from "@/lib/providers/mockRailway";
import {
  trainNumberSchema,
  stationCodeSchema,
  trainStatusQuerySchema,
} from "@/lib/validations/railway";

describe("Railway Provider & Fixtures", () => {
  const provider = new MockRailwayProvider();

  it("should fetch live train status for 12951 Mumbai Rajdhani", async () => {
    const status = await provider.getTrainStatus("12951");
    expect(status.trainNumber).toBe("12951");
    expect(status.trainName).toContain("RAJDHANI");
    expect(status.source.code).toBe("MMCT");
    expect(status.destination.code).toBe("NDLS");
    expect(status.runningState).toBe("RUNNING");
    expect(status.totalStopsCount).toBeGreaterThan(0);
    expect(status.completedStopsCount).toBeGreaterThan(0);
    expect(status.progressPercentage).toBeGreaterThanOrEqual(0);
    expect(status.progressPercentage).toBeLessThanOrEqual(100);
    expect(status.freshness).toBe("FIXTURE");
  });

  it("should throw 404 for nonexistent train", async () => {
    await expect(provider.getTrainStatus("99999")).rejects.toThrow();
  });

  it("should fetch full route stops for 12002 Shatabdi", async () => {
    const route = await provider.getTrainRoute("12002");
    expect(route.trainNumber).toBe("12002");
    expect(route.stops.length).toBeGreaterThan(0);
    expect(route.stops[0].scheduledArrival).toBe("START");
    expect(route.stops[route.stops.length - 1].scheduledDeparture).toBe("END");
  });

  it("should search trains by name or number", async () => {
    const results = await provider.searchTrain("Rajdhani");
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].trainName).toContain("RAJDHANI");

    const numberResults = await provider.searchTrain("22436");
    expect(numberResults.length).toBe(1);
    expect(numberResults[0].trainName).toContain("VANDE BHARAT");
  });

  it("should search stations by code or name", async () => {
    const results = await provider.searchStation("NDLS");
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].code).toBe("NDLS");

    const cityResults = await provider.searchStation("Mumbai");
    expect(cityResults.length).toBeGreaterThanOrEqual(1);
  });

  it("should generate a live station board for NDLS", async () => {
    const board = await provider.getStationBoard("NDLS");
    expect(board.station.code).toBe("NDLS");
    expect(board.trains.length).toBeGreaterThan(0);
    expect(board.trains.some((t) => t.type === "ARRIVAL" || t.type === "DEPARTURE")).toBe(true);
  });

  it("should find trains between MMCT and NDLS", async () => {
    const between = await provider.getTrainsBetweenStations("MMCT", "NDLS");
    expect(between.length).toBeGreaterThan(0);
    expect(between[0].trainNumber).toBe("12951");
  });
});

describe("Zod Railway Validations", () => {
  it("should validate valid 5-digit train number", () => {
    expect(trainNumberSchema.safeParse("12951").success).toBe(true);
    expect(trainNumberSchema.safeParse("12002").success).toBe(true);
  });

  it("should reject invalid train numbers", () => {
    expect(trainNumberSchema.safeParse("1295").success).toBe(false);
    expect(trainNumberSchema.safeParse("129510").success).toBe(false);
    expect(trainNumberSchema.safeParse("ABCDE").success).toBe(false);
  });

  it("should validate and uppercase station codes", () => {
    const res = stationCodeSchema.safeParse("ndls");
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toBe("NDLS");
    }
  });

  it("should validate train status query", () => {
    const res = trainStatusQuerySchema.safeParse({
      train: "12951",
      date: "2026-11-16",
    });
    expect(res.success).toBe(true);
  });
});
