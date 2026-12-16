import { describe, it, expect } from "vitest";
import { RailEngineProvider } from "@/lib/providers/railEngine";

describe.skipIf(process.env.RUN_LIVE !== "1" || !process.env.RAILWAY_API_KEY)("Live Railway Engine API Provider", () => {
  const provider = new RailEngineProvider({
    baseUrl: "https://railway-engine.apkscope.workers.dev",
    apiKey: process.env.RAILWAY_API_KEY || "",
  });

  it("should check live API health endpoint", async () => {
    const health = await provider.getHealth();
    expect(["OPERATIONAL"]).toContain(health.status);
  });

  it("should lookup live train 12951 from the actual API", async () => {
    const train = await provider.lookupTrain("12951");
    expect(train.trainNumber).toBe("12951");
    expect(train.trainName).toBeDefined();
    expect(train.source).toBeDefined();
    expect(train.destination).toBeDefined();
    // Verify identity validation: 12951 runs from Mumbai Central to New Delhi
    expect(train.sourceCode).toBe("MMCT");
    expect(train.destinationCode).toBe("NDLS");
  });

  it("should fetch live train status for 12951 from the actual API", async () => {
    const status = await provider.getTrainStatus("12951");
    expect(status.trainNumber).toBe("12951");
    expect(status.source.code).toBe("MMCT");
    expect(status.destination.code).toBe("NDLS");
    expect(status.runningState).toBeDefined();
    expect(typeof status.delayMinutes).toBe("number");
    expect(status.lastUpdated).toBeDefined();
    expect(status.freshness).toBe("LIVE");
  });

  it("should fetch live train status for 12002 Shatabdi from the actual API", async () => {
    const status = await provider.getTrainStatus("12002");
    expect(status.trainNumber).toBe("12002");
    expect(status.source.code).toBe("NDLS");
    expect(status.destination.code).toBe("RKMP");
    expect(status.runningState).toBeDefined();
  });

  it("should fetch complete enriched route for 12951 with halts and platforms", async () => {
    const route = await provider.getTrainRoute("12951");
    expect(route.trainNumber).toBe("12951");
    expect(route.stops.length).toBeGreaterThanOrEqual(7);
    expect(route.stops[0].station.code).toBe("MMCT");
    expect(route.stops[route.stops.length - 1].station.code).toBe("NDLS");
    expect(route.stops.some((s) => s.station.code === "ST")).toBe(true);
    expect(route.stops.some((s) => s.station.code === "BRC")).toBe(true);
  });

  it("should return 404 error for nonexistent train 99999", async () => {
    await expect(provider.lookupTrain("99999")).rejects.toThrow(
      "No running record for this service. Check the train number and departure date."
    );
  });
});
