import { DetectedIntent, ExtractedEntities } from "./types";
import { findFAQByQuery } from "./railwayKnowledgeBase";
import {
  normalizeSearchInput,
  resolveStationCode,
  searchTrainsCatalog,
  translateHindiAliases,
} from "@/lib/search/catalogSearch";

const NOISE_WORDS_FOR_TRAIN_SEARCH = new Set([
  "where", "is", "the", "train", "status", "live", "running", "now", "right",
  "abhi", "kaha", "kahan", "hai", "kitni", "late", "delay", "delayed", "on",
  "time", "kab", "pahuchegi", "pahunch", "rhi", "rahi", "chal", "rhi", "next",
  "station", "route", "timetable", "schedule", "stops", "show", "check", "tell",
  "me", "about", "what", "of", "for", "ka", "ki", "ke", "batao", "dikhao",
  "कहाँ", "कहा", "है", "कितनी", "लेट", "देरी", "कब", "पहुंचेगी", "ट्रेन", "का", "की", "के",
  "रूट", "स्टेटस", "बताओ", "दिखाओ", "लाइव", "चल", "रही", "समय", "सारणी",
]);

function extractStationFromQuery(query: string): string | undefined {
  const cleaned = translateHindiAliases(query);
  const words = cleaned.split(/[^a-z0-9]+/).filter(Boolean);
  // Check 2-word combinations then 1-word combinations against station resolver
  for (let i = 0; i < words.length - 1; i++) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (NOISE_WORDS_FOR_TRAIN_SEARCH.has(words[i])) continue;
    const code = resolveStationCode(pair);
    if (code) return code;
  }
  for (const w of words) {
    if (w.length < 3 || NOISE_WORDS_FOR_TRAIN_SEARCH.has(w)) continue;
    if (/^\d+$/.test(w)) continue;
    const code = resolveStationCode(w);
    if (code) return code;
  }
  return undefined;
}

function extractTrainNameCandidate(query: string): { trainNumber: string; trainName: string } | null {
  const translated = translateHindiAliases(query);
  const tokens = translated
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !NOISE_WORDS_FOR_TRAIN_SEARCH.has(t) && !/^\d+$/.test(t));

  if (tokens.length === 0) return null;
  const candidateQuery = tokens.join(" ");
  if (candidateQuery.length < 4) return null;
  // Do not treat a single city/station name (e.g. "Kanpur") as a train name
  if (tokens.length === 1 && resolveStationCode(candidateQuery)) return null;

  const matches = searchTrainsCatalog(candidateQuery, 1);
  if (matches.length > 0) {
    return {
      trainNumber: matches[0].trainNumber,
      trainName: matches[0].trainName,
    };
  }
  return null;
}

export function detectIntent(
  query: string,
  contextTrainNumber?: string
): DetectedIntent {
  const normalizedDigits = normalizeSearchInput(query);
  const normalized = normalizedDigits.trim().toLowerCase();
  const entities: ExtractedEntities = {};

  // 1. Extract 5-digit train number
  const trainNumberMatch = normalizedDigits.match(/\b([0-9]{5})\b/);
  if (trainNumberMatch) {
    entities.trainNumber = trainNumberMatch[1];
  }

  // 2. Extract between-stations corridor BEFORE defaulting to train name
  // Supports English ("from X to Y", "between X and Y") and Hindi/Hinglish ("X se Y jane wali", "X से Y तक")
  const betweenPatterns = [
    /(?:between|from)\s+([a-zA-Z\u0900-\u097F\s]+?)\s+(?:to|and)\s+([a-zA-Z\u0900-\u097F\s]+?)(?:\s+(?:train|trains|ke|jane|wali|batao|show|find|$))/i,
    /([a-zA-Z\u0900-\u097F\s]{2,25}?)\s+(?:se|से)\s+([a-zA-Z\u0900-\u097F\s]{2,25}?)\s+(?:jane\s+wali|jaane\s+wali|ke\s+liye|tak|aur|तक|जाने\s+वाली|की)\s*(?:train|trains|ट्रेन|गाड़ी|batao|बताओ)?/i,
    /(?:se|से)\s+([a-zA-Z\u0900-\u097F\s]+?)\s+(?:to|tak|तक|और)\s+([a-zA-Z\u0900-\u097F\s]+)/i,
  ];

  for (const pat of betweenPatterns) {
    const m = normalizedDigits.match(pat);
    if (m) {
      const srcCode = resolveStationCode(m[1].trim());
      const destCode = resolveStationCode(m[2].trim());
      if (srcCode && destCode && srcCode !== destCode) {
        entities.sourceStation = srcCode;
        entities.destinationStation = destCode;
        break;
      }
    }
  }

  // 3. Extract train name via full catalog if trainNumber wasn't specified and not a between-stations query
  if (!entities.trainNumber && !(entities.sourceStation && entities.destinationStation)) {
    const isExplicitRuleOrFaqQuery =
      /\b(rule|rules|policy|tdr|refund|tatkal|chart|charting|rac|wl|waiting|gnwl|rlwl|pqwl|tqwl|coach|classes|compensation|niyam|नियम|रिफंड|तत्काल|चार्ट)\b/i.test(
        normalized
      );
    if (!isExplicitRuleOrFaqQuery) {
      const resolvedTrain = extractTrainNameCandidate(query);
      if (resolvedTrain) {
        entities.trainNumber = resolvedTrain.trainNumber;
        entities.trainName = resolvedTrain.trainName;
      }
    }
  }

  // Inherit context train number if user asks follow-up ("where is it?", "Kanpur kab pahuchegi?")
  if (
    !entities.trainNumber &&
    !(entities.sourceStation && entities.destinationStation) &&
    contextTrainNumber &&
    /^[0-9]{5}$/.test(contextTrainNumber)
  ) {
    entities.trainNumber = contextTrainNumber;
  }

  // 4. Station ETA query (e.g. "Kanpur kab pahuchegi?" or "when will it reach Patna?")
  if (
    /(kab\s+pahuch|kab\s+aayeg|reach|arrive\s+at|arrival\s+at|कब\s+पहुंचेगी|कब\s+आएगी)/i.test(
      normalized
    )
  ) {
    const stn = extractStationFromQuery(query);
    if (stn) {
      entities.stationCode = stn;
      return {
        intent: "STATION_ETA",
        confidence: 0.9,
        entities,
        rawQuery: query,
      };
    }
  }

  // 5. Greetings
  if (
    (/^(hi|hello|hey|namaste|good\s+(morning|afternoon|evening)|who\s+are\s+you|help)\b/i.test(
      normalized
    ) ||
      /^(नमस्ते|नमस्कार|प्रणाम|मदद)(\s+|$)/i.test(normalized)) &&
    !entities.trainNumber &&
    !(entities.sourceStation && entities.destinationStation)
  ) {
    return {
      intent: "GREETING",
      confidence: 0.95,
      entities,
      rawQuery: query,
    };
  }

  // 6. Between Stations Corridor query
  if (entities.sourceStation && entities.destinationStation) {
    return {
      intent: "BETWEEN_STATIONS",
      confidence: 0.93,
      entities,
      rawQuery: query,
    };
  }

  // 7. Next Station specific query
  if (
    /(next\s+station|next\s+stop|upcoming\s+station|approaching\s+station|agla\s+station|अगला\s+स्टेशन|आगे\s+का\s+स्टेशन|अगला\s+स्टॉप)/i.test(
      normalized
    ) &&
    entities.trainNumber
  ) {
    return {
      intent: "NEXT_STATION",
      confidence: 0.95,
      entities,
      rawQuery: query,
    };
  }

  // 8. Delay Analysis specific query (English, Hindi, Hinglish)
  if (
    /((why\s+(is|was)|how\s+(much\s+)?(is|was))\s+.*?(delayed|late)|delay\s+(reason|rules|compensation|info)|is\s+.*?(late|delayed|on\s+time)|how\s+late|kitni\s+(late|deri|delay)|kitna\s+late|late\s+hai|देरी|लेट|विलंब|कितनी\s+देरी|समय\s+पर\s+है)/i.test(
      normalized
    ) &&
    entities.trainNumber
  ) {
    return {
      intent: "DELAY_ANALYSIS",
      confidence: 0.92,
      entities,
      rawQuery: query,
    };
  }

  // 9. Route / Timetable query
  if (
    /(route|stops|timetable|all\s+stations|schedule|halts|platform|रूट|स्टॉप|समय\s*सारणी|ठहराव|प्लेटफॉर्म)/i.test(
      normalized
    ) &&
    entities.trainNumber
  ) {
    return {
      intent: "ROUTE_TIMETABLE",
      confidence: 0.92,
      entities,
      rawQuery: query,
    };
  }

  // 10. Live Train Running Status query (English, Hindi, Hinglish)
  if (
    entities.trainNumber &&
    (/\b(status|where|track|location|live|running|position|kaha|kahan|kidhar)\b/i.test(
      normalized
    ) ||
      normalized.includes("कहाँ") ||
      normalized.includes("कहा") ||
      normalized.includes("स्थिति") ||
      normalized.includes("स्टेटस") ||
      normalized.includes("चल रही") ||
      normalized.includes("पहुंची") ||
      /^[0-9]{5}$/.test(normalized.trim()))
  ) {
    return {
      intent: "TRAIN_LIVE_STATUS",
      confidence: 0.96,
      entities,
      rawQuery: query,
    };
  }

  // 11. Train Info or default live status when trainNumber is present
  if (entities.trainNumber) {
    if (
      normalized.includes("info") ||
      normalized.includes("details") ||
      normalized.includes("what is") ||
      normalized.includes("tell me about") ||
      normalized.includes("जानकारी")
    ) {
      return {
        intent: "TRAIN_INFO",
        confidence: 0.9,
        entities,
        rawQuery: query,
      };
    }
    return {
      intent: "TRAIN_LIVE_STATUS",
      confidence: 0.88,
      entities,
      rawQuery: query,
    };
  }

  // 12. FAQ Knowledge Base query
  const faqMatch = findFAQByQuery(query);
  if (faqMatch) {
    entities.topic = faqMatch.id;
    return {
      intent: "RAILWAY_FAQ",
      confidence: 0.9,
      entities,
      rawQuery: query,
    };
  }

  // 13. General Journey Assistance
  if (
    /(journey|travel|trip|advice|guide|how\s+to|planning|station\s+help|यात्रा|सफर|मदद|गाइड)/i.test(
      normalized
    )
  ) {
    return {
      intent: "JOURNEY_ASSISTANCE",
      confidence: 0.85,
      entities,
      rawQuery: query,
    };
  }

  return {
    intent: "UNKNOWN",
    confidence: 0.4,
    entities,
    rawQuery: query,
  };
}
