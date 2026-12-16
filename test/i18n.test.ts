import { describe, it, expect } from "vitest";
import { translations } from "@/lib/i18n/translations";
import { detectIntent } from "@/lib/ai/intentDetector";
import { processAgentMessage } from "@/lib/ai/agentService";

describe("Bilingual Translations (English & Hindi)", () => {
  it("should have identical translation keys for both English and Hindi", () => {
    const enKeys = Object.keys(translations.en).sort();
    const hiKeys = Object.keys(translations.hi).sort();

    expect(enKeys).toEqual(hiKeys);
  });

  it("should not have empty translation strings in English or Hindi", () => {
    for (const [key, value] of Object.entries(translations.en)) {
      expect(value.trim().length, `Empty English value for key: ${key}`).toBeGreaterThan(0);
    }
    for (const [key, value] of Object.entries(translations.hi)) {
      expect(value.trim().length, `Empty Hindi value for key: ${key}`).toBeGreaterThan(0);
    }
  });

  it("should provide authentic Hindi brand and navigation translations", () => {
    expect(translations.hi["brand.name"]).toBe("रेलट्रैक इंडिया");
    expect(translations.hi["nav.home"]).toBe("होम");
    expect(translations.hi["nav.liveStatus"]).toBe("लाइव स्टेटस");
    expect(translations.hi["nav.aiAgent"]).toBe("एआई एजेंट");
    expect(translations.hi["search.tab.train"]).toBe("ट्रेन नंबर से");
  });
});

describe("AI Agent Hindi Intent Detection", () => {
  it("should detect TRAIN_LIVE_STATUS for Hindi train status queries", () => {
    const result1 = detectIntent("ट्रेन 12566 कहाँ है?");
    expect(result1.intent).toBe("TRAIN_LIVE_STATUS");
    expect(result1.entities.trainNumber).toBe("12566");

    const result2 = detectIntent("12951 का लाइव स्टेटस बताओ");
    expect(result2.intent).toBe("TRAIN_LIVE_STATUS");
    expect(result2.entities.trainNumber).toBe("12951");
  });

  it("should detect DELAY_ANALYSIS for Hindi delay queries", () => {
    const result = detectIntent("क्या ट्रेन 15565 लेट है?");
    expect(result.intent).toBe("DELAY_ANALYSIS");
    expect(result.entities.trainNumber).toBe("15565");
  });

  it("should detect NEXT_STATION for Hindi next station queries", () => {
    const result = detectIntent("ट्रेन 12002 का अगला स्टेशन कौन सा है?");
    expect(result.intent).toBe("NEXT_STATION");
    expect(result.entities.trainNumber).toBe("12002");
  });

  it("should detect ROUTE_TIMETABLE for Hindi route queries", () => {
    const result = detectIntent("ट्रेन 12301 का रूट और समय सारणी दिखाओ");
    expect(result.intent).toBe("ROUTE_TIMETABLE");
    expect(result.entities.trainNumber).toBe("12301");
  });

  it("should detect GREETING for Hindi greetings", () => {
    const result = detectIntent("नमस्ते रेलट्रैक एआई");
    expect(result.intent).toBe("GREETING");
  });

  it("should detect RAILWAY_FAQ for Hindi Tatkal and Chart rules", () => {
    const resultTatkal = detectIntent("तत्काल बुकिंग के नियम क्या हैं?");
    expect(resultTatkal.intent).toBe("RAILWAY_FAQ");
    expect(resultTatkal.entities.topic).toBe("tatkal-rules");

    const resultChart = detectIntent("आरक्षण चार्ट कब तैयार होता है?");
    expect(resultChart.intent).toBe("RAILWAY_FAQ");
    expect(resultChart.entities.topic).toBe("chart-preparation");
  });
});

describe("AI Agent Hindi Response Synthesis", () => {
  it("should generate greeting in Hindi when requested in Hindi", async () => {
    const response = await processAgentMessage({
      message: "नमस्ते",
      language: "hi",
    });

    expect(response.role).toBe("assistant");
    expect(response.content).toContain("नमस्ते! मैं **रेलट्रैक एआई**");
    expect(response.suggestedQuestions?.length).toBeGreaterThan(0);
  });

  it("should label simulated status in Hindi when queried in Hindi", async () => {
    const response = await processAgentMessage({
      message: "ट्रेन 12566 कहाँ है?",
      language: "hi",
    });

    expect(response.role).toBe("assistant");
    expect(response.content).toContain("डेमो स्टेटस");
    expect(response.content).toContain("12566");
  });
});
