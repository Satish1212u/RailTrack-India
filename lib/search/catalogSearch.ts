import {
  getAllCatalogStations,
  getAllCatalogTrains,
  getStationFromCatalog,
  getTrainFromCatalog,
  toTrainSearchResult,
} from "@/lib/data/catalog";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import {
  StationReference,
  StationSearchResult,
  TrainSearchResult,
  TrainsBetweenResult,
} from "@/types/railway";

// Normalize Devanagari digits (०-९ -> 0-9) and common punctuation
export function normalizeSearchInput(raw: string): string {
  const devanagariDigits = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
  let text = raw;
  devanagariDigits.forEach((d, idx) => {
    text = text.replaceAll(d, String(idx));
  });
  return text.trim();
}

// Hindi / Hinglish keyword normalization map for train & station search
const HINDI_TO_ENGLISH_TERMS: Record<string, string> = {
  "बिहार संपर्क क्रांति": "bihar sampark kranti",
  "बिहार एस क्रांति": "bihar sampark kranti",
  "संपर्क क्रांति": "sampark kranti",
  "बिहार": "bihar",
  "वैशाली": "vaishali",
  "अमृत भारत": "amrit bharat",
  "राजधानी": "rajdhani",
  "शताब्दी": "shatabdi",
  "जन शताब्दी": "jan shatabdi",
  "वंदे भारत": "vande bharat",
  "दुरंतो": "duronto",
  "गरीब रथ": "garib rath",
  "केरल": "kerala",
  "केरला": "kerala",
  "एक्सप्रेस": "express",
  "सुपरफास्ट": "superfast",
  "मुंबई": "mumbai",
  "नई दिल्ली": "new delhi",
  "दिल्ली": "delhi",
  "आनंद विहार": "anand vihar",
  "दरभंगा": "darbhanga",
  "कानपुर": "kanpur",
  "लखनऊ": "lucknow",
  "गोरखपुर": "gorakhpur",
  "वाराणसी": "varanasi",
  "बनारस": "varanasi",
  "हावड़ा": "howrah",
  "कोलकाता": "kolkata",
  "पटना": "patna",
  "राजेंद्र नगर": "rajendra nagar",
  "भोपाल": "bhopal",
  "रानी कमलापति": "rani kamlapati",
  "अजमेर": "ajmer",
  "बांद्रा": "bandra",
  "प्रयागराज": "prayagraj",
  "इलाहाबाद": "prayagraj",
  "समस्तीपुर": "samastipur",
  "मुजफ्फरपुर": "muzaffarpur",
  "तिरुवनंतपुरम": "thiruvananthapuram",
  "त्रिवेंद्रम": "thiruvananthapuram",
  "सूरत": "surat",
  "वडोदरा": "vadodara",
  "कोटा": "kota",
  "झांसी": "jhansi",
  "ग्वालियर": "gwalior",
  "आगरा": "agra",
  "चेन्नई": "chennai",
  "बेंगलुरु": "bengaluru",
  "बंगलौर": "bengaluru",
  "पुणे": "pune",
  "अहमदाबाद": "ahmedabad",
  "जयपुर": "jaipur",
  "ललितग्राम": "lalitgram",
  "गोंडा": "gonda",
};

const STATION_CITY_ALIASES: Record<string, string> = {
  "new delhi": "NDLS",
  delhi: "NDLS",
  "anand vihar": "ANVT",
  "anand vihar terminal": "ANVT",
  mumbai: "MMCT",
  "mumbai central": "MMCT",
  bombay: "MMCT",
  csmt: "CSMT",
  cst: "CSMT",
  bandra: "BDTS",
  "bandra terminus": "BDTS",
  darbhanga: "DBG",
  kanpur: "CNB",
  "kanpur central": "CNB",
  lucknow: "LKO",
  aishbagh: "ASH",
  gorakhpur: "GKP",
  varanasi: "BSB",
  banaras: "BSB",
  kashi: "BSB",
  howrah: "HWH",
  kolkata: "HWH",
  patna: "PNBE",
  "rajendra nagar": "RJPB",
  bhopal: "BPL",
  "rani kamlapati": "RKMP",
  habibganj: "RKMP",
  ajmer: "AII",
  prayagraj: "PRYJ",
  allahabad: "PRYJ",
  samastipur: "SPJ",
  muzaffarpur: "MFP",
  lalitgram: "LLP",
  trivandrum: "TVC",
  thiruvananthapuram: "TVC",
  chennai: "MAS",
  bengaluru: "SBC",
  bangalore: "SBC",
  pune: "PUNE",
  surat: "ST",
  vadodara: "BRC",
  baroda: "BRC",
  kota: "KOTA",
  gonda: "GD",
  jhansi: "VGLJ",
  gwalior: "GWL",
  agra: "AGC",
  dhanbad: "DHN",
  gaya: "GAYA",
  asansol: "ASN",
};

export function translateHindiAliases(text: string): string {
  let out = normalizeSearchInput(text).toLowerCase();
  // Replace longest Hindi phrases first
  const entries = Object.entries(HINDI_TO_ENGLISH_TERMS).sort(
    (a, b) => b[0].length - a[0].length
  );
  for (const [hi, en] of entries) {
    if (out.includes(hi)) {
      out = out.replaceAll(hi, en);
    }
  }
  return out.replace(/\s+/g, " ").trim();
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 4;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function expandTrainAbbrevTokens(tokens: string[]): string[] {
  const abbr: Record<string, string> = {
    s: "sampark",
    kr: "kranti",
    exp: "express",
    sf: "superfast",
    raj: "rajdhani",
    shtb: "shatabdi",
    vb: "vande",
    jn: "junction",
  };
  return tokens.map((tok) => abbr[tok] || tok);
}

function tokenFuzzyScore(queryTokens: string[], targetText: string): number {
  const targetClean = targetText.toLowerCase();
  const targetWords = targetClean.split(/[^a-z0-9]+/).filter(Boolean);
  let matched = 0;
  let score = 0;

  for (const qt of queryTokens) {
    if (qt.length < 2) {
      if (targetWords.some((w) => w.startsWith(qt))) {
        matched++;
        score += 15;
      }
      continue;
    }
    if (targetClean.includes(qt)) {
      matched++;
      score += targetWords.includes(qt) ? 45 : 32;
      continue;
    }
    // Typo tolerance: check edit distance against target words
    let bestDist = 4;
    for (const tw of targetWords) {
      if (Math.abs(tw.length - qt.length) <= 2) {
        const d = editDistance(qt, tw);
        if (d < bestDist) bestDist = d;
      }
    }
    const maxAllowed = qt.length >= 6 ? 2 : 1;
    if (bestDist <= maxAllowed) {
      matched++;
      score += bestDist === 1 ? 24 : 16;
    }
  }

  if (matched === 0) return 0;
  // Require majority of meaningful tokens to match
  const ratio = matched / queryTokens.length;
  if (ratio < 0.6 && queryTokens.length > 1) return 0;
  return score + Math.round(ratio * 40);
}

export function searchTrainsCatalog(query: string, limit = 15): TrainSearchResult[] {
  const raw = normalizeSearchInput(query);
  if (!raw) return [];

  const translated = translateHindiAliases(raw);
  const queryUpper = raw.toUpperCase();
  const queryLower = translated.toLowerCase();
  const rawTokens = queryLower.split(/[^a-z0-9]+/).filter(Boolean);
  const expandedTokens = expandTrainAbbrevTokens(rawTokens);

  const scored: Array<{ score: number; result: TrainSearchResult }> = [];
  const allTrains = getAllCatalogTrains();

  // Check if query looks like a station code (2-5 letters)
  const maybeStationCode = /^[A-Z]{2,5}$/.test(queryUpper) ? queryUpper : null;

  for (const train of allTrains) {
    let score = 0;
    const verified = VERIFIED_SCHEDULES[train.trainNumber];

    // 1. Train Number matching
    if (train.trainNumber === raw) {
      score = 1000;
    } else if (/^\d+$/.test(raw)) {
      if (train.trainNumber.startsWith(raw)) {
        score = 850 - (train.trainNumber.length - raw.length) * 10;
      } else if (train.trainNumber.includes(raw)) {
        score = 650;
      }
    }

    // 2. Alias matching (Hindi & English)
    if (score === 0 && verified) {
      const lowerRaw = raw.toLowerCase();
      for (const alias of [...verified.hindiAliases, ...verified.englishAliases]) {
        const aLower = alias.toLowerCase();
        if (aLower === lowerRaw || aLower === queryLower) {
          score = Math.max(score, 920);
        } else if (aLower.includes(lowerRaw) || aLower.includes(queryLower)) {
          score = Math.max(score, 780);
        } else if (queryLower.includes(aLower) && aLower.length >= 4) {
          score = Math.max(score, 740);
        }
      }
    }

    // 3. Name & Endpoint matching
    if (score === 0) {
      const nameLower = train.trainName.toLowerCase();
      if (nameLower === queryLower) {
        score = 900;
      } else if (nameLower.startsWith(queryLower)) {
        score = 800;
      } else if (nameLower.includes(queryLower)) {
        score = 700;
      } else if (
        maybeStationCode &&
        (train.source.code === maybeStationCode || train.destination.code === maybeStationCode)
      ) {
        score = 520;
      } else if (expandedTokens.length > 0) {
        const searchable = `${train.trainName} ${train.source.code} ${train.source.name} ${train.destination.code} ${train.destination.name} ${train.type}`;
        const fuzzy = tokenFuzzyScore(expandedTokens, searchable);
        if (fuzzy > 0) {
          score = 300 + fuzzy;
        }
      }
    }

    if (score > 0) {
      // Slightly boost verified schedules and popular trains on exact ties
      if (verified) score += 25;
      if (train.trainNumber === "12566" || train.trainNumber === "12951") score += 2;
      scored.push({
        score,
        result: toTrainSearchResult(train, verified?.operatingDays),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.result.trainNumber.localeCompare(b.result.trainNumber));
  return scored.slice(0, limit).map((item) => item.result);
}

export function searchStationsCatalog(query: string, limit = 15): StationSearchResult[] {
  const raw = normalizeSearchInput(query);
  if (!raw) return [];

  const translated = translateHindiAliases(raw);
  const upper = raw.toUpperCase();
  const aliasCode = STATION_CITY_ALIASES[translated];

  const scored: Array<{ score: number; station: StationReference }> = [];
  for (const s of getAllCatalogStations()) {
    let score = 0;
    if (s.code === upper || (aliasCode && s.code === aliasCode)) {
      score = 1000;
    } else if (s.code.startsWith(upper)) {
      score = 850;
    } else {
      const nameLower = s.name.toLowerCase();
      if (nameLower === translated) {
        score = 900;
      } else if (nameLower.startsWith(translated)) {
        score = 750;
      } else if (nameLower.includes(translated)) {
        score = 620;
      } else if (s.state && s.state.toLowerCase().includes(translated)) {
        score = 400;
      } else if (translated.length >= 4 && editDistance(translated, nameLower.split(" ")[0]) <= 1) {
        score = 350;
      }
    }

    if (score > 0) {
      scored.push({ score, station: s });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.station.code.localeCompare(b.station.code));
  return scored.slice(0, limit).map((item) => item.station);
}

export function resolveStationCode(input: string): string | null {
  const raw = normalizeSearchInput(input);
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (getStationFromCatalog(upper)) return upper;

  const translated = translateHindiAliases(raw);
  if (STATION_CITY_ALIASES[translated]) return STATION_CITY_ALIASES[translated];

  const matches = searchStationsCatalog(raw, 1);
  return matches[0]?.code || null;
}

export function findTrainsBetweenInCatalog(
  fromCode: string,
  toCode: string
): TrainsBetweenResult[] {
  const cleanFrom = fromCode.trim().toUpperCase();
  const cleanTo = toCode.trim().toUpperCase();
  const results: TrainsBetweenResult[] = [];
  const seen = new Set<string>();

  // 1. Verified multi-stop schedules (matches intermediate halts too!)
  for (const sched of Object.values(VERIFIED_SCHEDULES)) {
    const fromIdx = sched.stops.findIndex((s) => s.station.code === cleanFrom);
    const toIdx = sched.stops.findIndex((s) => s.station.code === cleanTo);
    if (fromIdx !== -1 && toIdx !== -1 && fromIdx < toIdx) {
      const fromStop = sched.stops[fromIdx];
      const toStop = sched.stops[toIdx];
      seen.add(sched.trainNumber);
      results.push({
        trainNumber: sched.trainNumber,
        trainName: sched.trainName,
        source: sched.source,
        destination: sched.destination,
        fromStationCode: cleanFrom,
        toStationCode: cleanTo,
        fromDepartureTime: fromStop.scheduledDeparture,
        toArrivalTime: toStop.scheduledArrival,
        durationFormatted: sched.totalDurationFormatted,
        runningDays: sched.operatingDays,
        classes: sched.classes,
        type: sched.type,
        freshness: "TIMETABLE",
      });
    }
  }

  // 2. Direct origin -> destination matches across all 5,142 catalog trains
  for (const train of getAllCatalogTrains()) {
    if (seen.has(train.trainNumber)) continue;
    if (train.source.code === cleanFrom && train.destination.code === cleanTo) {
      seen.add(train.trainNumber);
      results.push({
        trainNumber: train.trainNumber,
        trainName: train.trainName,
        source: train.source,
        destination: train.destination,
        fromStationCode: cleanFrom,
        toStationCode: cleanTo,
        fromDepartureTime: train.departureTime,
        toArrivalTime: train.arrivalTime,
        durationFormatted: train.durationFormatted,
        runningDays: ["Check schedule"],
        classes: train.classes,
        type: train.type,
        freshness: "TIMETABLE",
      });
    }
  }

  return results;
}

export function getCatalogTrainSummary(trainNumber: string) {
  return getTrainFromCatalog(trainNumber);
}
