import { describe, it, expect, beforeEach } from "vitest";
import { getRailwayProvider, resetRailwayProvider } from "@/lib/providers";
import { trainLookupQuerySchema } from "@/lib/validations/railway";

describe("Automatic Train Identification & Lookup", () => {
  beforeEach(() => {
    process.env.RAILWAY_PROVIDER = "mock";
    resetRailwayProvider();
  });

  it("should validate valid 5-digit numeric train numbers", () => {
    expect(trainLookupQuerySchema.safeParse({ number: "12951" }).success).toBe(true);
    expect(trainLookupQuerySchema.safeParse({ number: "12002" }).success).toBe(true);
    expect(trainLookupQuerySchema.safeParse({ number: "22436" }).success).toBe(true);
  });

  it("should reject invalid train numbers", () => {
    // 4 digits
    expect(trainLookupQuerySchema.safeParse({ number: "1295" }).success).toBe(false);
    // 6 digits
    expect(trainLookupQuerySchema.safeParse({ number: "129510" }).success).toBe(false);
    // Non-numeric
    expect(trainLookupQuerySchema.safeParse({ number: "ABCDE" }).success).toBe(false);
    // Empty
    expect(trainLookupQuerySchema.safeParse({ number: "" }).success).toBe(false);
  });

  it("should automatically resolve 12951 to Mumbai Rajdhani with route", async () => {
    const provider = getRailwayProvider();
    const result = await provider.lookupTrain("12951");

    expect(result.trainNumber).toBe("12951");
    expect(result.trainName).toContain("RAJDHANI");
    expect(result.source).toContain("Mumbai Central");
    expect(result.destination).toContain("New Delhi");
    expect(result.sourceCode).toBe("MMCT");
    expect(result.destinationCode).toBe("NDLS");
  });

  it("should automatically resolve 12002 to Bhopal Shatabdi", async () => {
    const provider = getRailwayProvider();
    const result = await provider.lookupTrain("12002");

    expect(result.trainNumber).toBe("12002");
    expect(result.trainName).toContain("SHATABDI");
    expect(result.source).toContain("New Delhi");
    expect(result.destination).toContain("Rani Kamlapati");
  });

  it("should automatically resolve 22436 to Vande Bharat Express", async () => {
    const provider = getRailwayProvider();
    const result = await provider.lookupTrain("22436");

    expect(result.trainNumber).toBe("22436");
    expect(result.trainName).toContain("VANDE BHARAT");
    expect(result.source).toContain("New Delhi");
    expect(result.destination).toContain("Varanasi");
  });

  it("should throw a 404 error with friendly message for nonexistent train number", async () => {
    const provider = getRailwayProvider();
    await expect(provider.lookupTrain("99999")).rejects.toThrow(
      "Train not found. Please check the train number."
    );
  });
});
