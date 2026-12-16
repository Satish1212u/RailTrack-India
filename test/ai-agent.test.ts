import { describe, it, expect } from "vitest";
import { detectIntent } from "@/lib/ai/intentDetector";
import { findFAQByQuery, RAILWAY_KNOWLEDGE_BASE } from "@/lib/ai/railwayKnowledgeBase";
import { processAgentMessage } from "@/lib/ai/agentService";
import { POST } from "@/app/api/ai/chat/route";
import { NextRequest } from "next/server";

describe("AI Personal Railway Agent - Intent Detector", () => {
  it("should detect greeting queries", () => {
    const res = detectIntent("Hello, who are you and how can you help me?");
    expect(res.intent).toBe("GREETING");
    expect(res.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it("should detect live train status intent with 5-digit train number", () => {
    const res = detectIntent("Check running status of train 12566");
    expect(res.intent).toBe("TRAIN_LIVE_STATUS");
    expect(res.entities.trainNumber).toBe("12566");
  });

  it("should resolve train name to number (Bihar Sampark Kranti)", () => {
    const res = detectIntent("Where is Bihar Sampark Kranti right now?");
    expect(res.entities.trainNumber).toBe("12566");
    expect(res.intent).toBe("TRAIN_LIVE_STATUS");
  });

  it("should detect next station queries", () => {
    const res = detectIntent("What is the next station for 12002?");
    expect(res.intent).toBe("NEXT_STATION");
    expect(res.entities.trainNumber).toBe("12002");
  });

  it("should detect delay analysis queries", () => {
    const res = detectIntent("Why is train 12951 delayed?");
    expect(res.intent).toBe("DELAY_ANALYSIS");
    expect(res.entities.trainNumber).toBe("12951");
  });

  it("should detect route timetable queries", () => {
    const res = detectIntent("Show full route timetable for train 15565");
    expect(res.intent).toBe("ROUTE_TIMETABLE");
    expect(res.entities.trainNumber).toBe("15565");
  });

  it("should match Indian Railways FAQ queries", () => {
    const res = detectIntent("When is the reservation chart prepared?");
    expect(res.intent).toBe("RAILWAY_FAQ");
    expect(res.entities.topic).toBe("chart-preparation");
  });

  it("should match 3-hour delay refund rules", () => {
    const res = detectIntent("What is the train delay refund TDR rule?");
    expect(res.intent).toBe("RAILWAY_FAQ");
    expect(res.entities.topic).toBe("delay-rules");
  });
});

describe("AI Personal Railway Agent - Knowledge Base", () => {
  it("should have comprehensive railway entries", () => {
    expect(RAILWAY_KNOWLEDGE_BASE.length).toBeGreaterThanOrEqual(5);
    const chartFaq = findFAQByQuery("when is chart prepared");
    expect(chartFaq).toBeDefined();
    expect(chartFaq?.id).toBe("chart-preparation");
  });
});

describe("AI Personal Railway Agent - Service Processing", () => {
  it("should respond politely to greeting with capabilities", async () => {
    const res = await processAgentMessage({ message: "Hello RailTrack AI" });
    expect(res.role).toBe("assistant");
    expect(res.content).toContain("RailTrack AI");
    expect(res.suggestedQuestions?.length).toBeGreaterThan(0);
  });

  it("should fetch live train status and include structured card data", async () => {
    const res = await processAgentMessage({
      message: "Check running status of train 12566",
    });
    expect(res.role).toBe("assistant");
    expect(res.intent).toBe("TRAIN_LIVE_STATUS");
    expect(res.content).toContain("12566");
    if (res.structuredData?.trainStatus) {
      expect(res.structuredData.trainStatus.trainNumber).toBe("12566");
    }
  });

  it("should explain train delay and passenger refund rights", async () => {
    const res = await processAgentMessage({
      message: "Explain delay rules for Indian Railways",
    });
    expect(res.intent).toBe("RAILWAY_FAQ");
    expect(res.content).toContain("TDR");
    expect(res.content).toContain("3-Hour");
  });

  it("should handle nonexistent train gracefully without inventing locations", async () => {
    const res = await processAgentMessage({
      message: "Where is train 99999?",
    });
    expect(res.content).toContain("could not retrieve a live active running record");
  });
});

describe("AI Personal Railway Agent - API Route POST /api/ai/chat", () => {
  it("should process valid chat request", async () => {
    const req = new NextRequest("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "What are Tatkal booking timings?" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.content).toContain("Tatkal");
  });

  it("should return 400 for empty message", async () => {
    const req = new NextRequest("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
