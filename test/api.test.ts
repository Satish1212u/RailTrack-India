import { describe, it, expect, beforeEach } from "vitest";
import { getRailwayProvider, resetRailwayProvider } from "@/lib/providers";

describe("RailTrack Internal Provider & Route Logic", () => {
  beforeEach(() => {
    process.env.RAILWAY_PROVIDER = "mock";
    resetRailwayProvider();
  });

  it("should get provider instance as MockRailwayProvider in test mode", () => {
    const provider = getRailwayProvider();
    expect(provider.name).toContain("Fixture");
  });

  it("should return detailed train status with delay and stations", async () => {
    const provider = getRailwayProvider();
    const status = await provider.getTrainStatus("12951");

    expect(status.trainNumber).toBe("12951");
    expect(status.source.code).toBe("MMCT");
    expect(status.destination.code).toBe("NDLS");
    expect(status.runningState).toBeDefined();
    expect(status.progressPercentage).toBeGreaterThanOrEqual(0);
    expect(status.lastReportedStation).not.toBeNull();
  });

  it("should calculate trains between stations properly", async () => {
    const provider = getRailwayProvider();
    expect(provider.getTrainsBetweenStations).toBeDefined();
    const trains = await provider.getTrainsBetweenStations!("MMCT", "NDLS");

    expect(trains.length).toBeGreaterThan(0);
    expect(trains[0].trainNumber).toBe("12951");
    expect(trains[0].fromDepartureTime).toBe("17:00");
  });

  it("should return station board with arrivals and departures", async () => {
    const provider = getRailwayProvider();
    const board = await provider.getStationBoard("NDLS");

    expect(board.station.code).toBe("NDLS");
    expect(board.trains.length).toBeGreaterThan(0);

    const arrivals = board.trains.filter((t) => t.type === "ARRIVAL");
    const departures = board.trains.filter((t) => t.type === "DEPARTURE");
    expect(arrivals.length + departures.length).toBe(board.trains.length);
  });
});
