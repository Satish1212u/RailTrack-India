import { getRailwayProvider } from "@/lib/providers";
import { detectIntent } from "./intentDetector";
import { findFAQByQuery } from "./railwayKnowledgeBase";
import { AgentMessage } from "./types";
import { TrainStatusResult, TrainRouteResult, TrainLookupResult } from "@/types/railway";
import { formatDelay } from "@/lib/utils";

function formatDelayText(delayMinutes: number | null | undefined, isHindi = false): string {
  if (delayMinutes === null || delayMinutes === undefined || !Number.isFinite(delayMinutes)) {
    return isHindi ? "देरी की जानकारी उपलब्ध नहीं" : "delay information unavailable";
  }
  if (isHindi) {
    if (delayMinutes <= 0) return "समय पर (0 मिनट देरी)";
    if (delayMinutes < 60) return `${delayMinutes} मिनट देरी से`;
    const hours = Math.floor(delayMinutes / 60);
    const mins = delayMinutes % 60;
    return `${hours} घंटे ${mins > 0 ? `${mins} मिनट ` : ""}देरी से`;
  }
  return formatDelay(delayMinutes).text.toLowerCase();
}

export async function processAgentMessage(params: {
  message: string;
  contextTrainNumber?: string;
  language?: "en" | "hi";
}): Promise<AgentMessage> {
  const { message, contextTrainNumber } = params;
  const isHindi = params.language === "hi" || /[\u0900-\u097F]/.test(message);
  const detected = detectIntent(message, contextTrainNumber);
  const provider = getRailwayProvider();
  const timestamp = new Date().toISOString();
  const id = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  const defaultSuggestedQuestions = isHindi
    ? [
        "ट्रेन 12566 का रनिंग स्टेटस देखें",
        "ट्रेन 12951 अभी कहाँ है?",
        "आरक्षण चार्ट कब तैयार होता है?",
        "3 घंटे की ट्रेन देरी रिफंड नियम समझाइए",
      ]
    : [
        "Check running status of train 12566",
        "Where is train 12951 right now?",
        "When is the reservation chart prepared?",
        "Explain the 3-hour train delay refund rule",
      ];

  // 1. GREETING
  if (detected.intent === "GREETING") {
    if (isHindi) {
      return {
        id,
        role: "assistant",
        timestamp,
        intent: "GREETING",
        content: `नमस्ते! मैं **रेलट्रैक एआई** (RailTrack AI) हूँ, आपका भारतीय रेलवे यात्रा सहायक।\n\nमैं आपकी इन चीज़ों में मदद कर सकता हूँ:\n- **लाइव ट्रेन स्टेटस व देरी** (उदा. *"12566 कहाँ है?"* या *"बिहार संपर्क क्रांति कितनी लेट है?"*)\n- **ट्रेन रूट और समय सारणी** (उदा. *"15565 का रूट क्या है?"*)\n- **अगला स्टेशन व ईटीए** (उदा. *"12002 का अगला स्टेशन कौन सा है?"*)\n- **स्टेशनों के बीच ट्रेनें** (उदा. *"दिल्ली से दरभंगा जाने वाली ट्रेन बताओ"*)\n- **रेलवे नियम व सामान्य मार्गदर्शन** (तत्काल, चार्ट समय, 3 घंटे देरी रिफंड नियम)\n\nआज मैं आपकी यात्रा में क्या सहायता कर सकता हूँ?`,
        suggestedQuestions: [
          "ट्रेन 12566 का रनिंग स्टेटस देखें",
          "ट्रेन 12951 तेजस राजधानी कहाँ है?",
          "दिल्ली से दरभंगा जाने वाली ट्रेन बताओ",
          "ट्रेन देरी रिफंड के नियम समझाइए",
        ],
        structuredData: {
          type: "quick_help",
          actions: [
            {
              label: "ट्रेन 12566 ट्रैक करें (बिहार संपर्क क्रांति)",
              query: "ट्रेन 12566 का रनिंग स्टेटस देखें",
              variant: "primary",
            },
            {
              label: "ट्रेन 12951 ट्रैक करें (मुंबई राजधानी)",
              query: "ट्रेन 12951 अभी कहाँ है?",
              variant: "secondary",
            },
            {
              label: "तत्काल व चार्ट नियम",
              query: "आरक्षण चार्ट कब तैयार होता है?",
              variant: "secondary",
            },
          ],
        },
      };
    }

    return {
      id,
      role: "assistant",
      timestamp,
      intent: "GREETING",
      content: `Hello! I am **RailTrack AI**, your Indian Railway journey assistant.\n\nI can help you with:\n- **Live Train Status & Delay** (e.g., *"Where is train 12566?"* or *"12566 abhi kaha hai?"*)\n- **Train Route & Timetables** (e.g., *"What is the route for 15565?"*)\n- **Next Station & ETAs** (e.g., *"What is the next station for 12002?"*)\n- **Trains Between Stations** (e.g., *"Delhi se Darbhanga jane wali train batao"*)\n- **General Railway Rules & FAQs** (Tatkal timings, chart preparation, 3-hour delay TDR refund)\n\nHow may I assist your journey today?`,
      suggestedQuestions: [
        "Check running status of train 12566",
        "Track train 12951 Tejas Rajdhani",
        "Trains from New Delhi to Darbhanga",
        "Explain train delay refund rules",
      ],
      structuredData: {
        type: "quick_help",
        actions: [
          {
            label: "Track Train 12566 (Bihar Sampark Kranti)",
            query: "Check running status of train 12566",
            variant: "primary",
          },
          {
            label: "Track Train 12951 (Mumbai Rajdhani)",
            query: "Where is train 12951 right now?",
            variant: "secondary",
          },
          {
            label: "Tatkal & Chart Rules",
            query: "When is the reservation chart prepared?",
            variant: "secondary",
          },
        ],
      },
    };
  }

  // Helper when live status fails (e.g. missing credentials or 404/429): show honest reason + static timetable if available
  const buildLiveUnavailableReply = async (
    trainNumber: string,
    intent: AgentMessage["intent"],
    err: any
  ): Promise<AgentMessage> => {
    let route: TrainRouteResult | null = null;
    try {
      route = await provider.getTrainRoute(trainNumber);
    } catch {
      route = null;
    }

    const isCredMissing = err?.code === "CREDENTIALS_REQUIRED" || err?.status === 503;
    const reasonText = isHindi
      ? isCredMissing
        ? "लाइव रनिंग स्टेटस देखने के लिए सर्वर पर अधिकृत रेलवे एपीआई कुंजी (`RAILRADAR_API_KEY` या `RAILWAY_API_KEY`) कॉन्फ़िगर नहीं है।"
        : err?.message || "इस समय लाइव रनिंग रिकॉर्ड उपलब्ध नहीं है।"
      : isCredMissing
      ? "Live running telemetry requires server-side railway API credentials (`RAILRADAR_API_KEY` or `RAILWAY_API_KEY`). Live data is not fabricated when credentials are missing."
      : err?.message || "I could not retrieve a live active running record at this moment.";

    if (route) {
      const content = isHindi
        ? `### ℹ️ ट्रेन ${route.trainNumber} — ${route.trainName} (केवल समय सारणी)\n\n**लाइव स्थिति उपलब्ध नहीं:** ${reasonText}\n\n**सत्यापित समय सारणी विवरण:**\n- **स्रोत → गंतव्य:** ${route.source.name} (${route.source.code}) → ${route.destination.name} (${route.destination.code})\n- **प्रस्थान / आगमन:** \`${route.stops[0]?.scheduledDeparture || "--:--"}\` → \`${route.stops.at(-1)?.scheduledArrival || "--:--"}\`\n- **कुल दूरी:** ${route.totalDistanceKm} किमी (${route.stops.length} स्टॉप)\n\nकृपया लाइव स्थिति की पुष्टि [NTES](https://enquiry.indianrail.gov.in/mntes/) पर करें।`
        : `### ℹ️ Train ${route.trainNumber} — ${route.trainName} (Scheduled Timetable Only)\n\n**Live Telemetry Unavailable:** ${reasonText}\n\n**Verified Timetable Information:**\n- **Origin → Destination:** ${route.source.name} (${route.source.code}) → ${route.destination.name} (${route.destination.code})\n- **Scheduled Dep / Arr:** \`${route.stops[0]?.scheduledDeparture || "--:--"}\` → \`${route.stops.at(-1)?.scheduledArrival || "--:--"}\`\n- **Total Distance:** ${route.totalDistanceKm} km (${route.stops.length} stops)\n\nVerify live running status on [NTES](https://enquiry.indianrail.gov.in/mntes/).`;

      return {
        id,
        role: "assistant",
        timestamp,
        intent,
        content,
        suggestedQuestions: isHindi
          ? [`ट्रेन ${trainNumber} का पूरा रूट दिखाएं`, "ट्रेन देरी रिफंड नियम समझाइए"]
          : [`Show route timetable of train ${trainNumber}`, "Explain the 3-hour train delay refund rule"],
        structuredData: {
          type: "train_route",
          trainRoute: route,
        },
      };
    }

    return {
      id,
      role: "assistant",
      timestamp,
      intent,
      content: isHindi
        ? `### ℹ️ ट्रेन ${trainNumber} ट्रैकिंग अपडेट\n\nइस समय ट्रेन **${trainNumber}** का लाइव रनिंग रिकॉर्ड प्राप्त नहीं हो सका।\n\n**कारण:** ${reasonText}`
        : `### ℹ️ Train ${trainNumber} Tracking Update\n\nI could not retrieve a live active running record for train **${trainNumber}** at this moment.\n\n**Reason:** ${reasonText}\n\nPlease verify that **${trainNumber}** is a valid 5-digit train number or check [NTES](https://enquiry.indianrail.gov.in/mntes/).`,
      suggestedQuestions: defaultSuggestedQuestions,
    };
  };

  // 2. STATION ETA QUERY (e.g. "Kanpur kab pahuchegi?")
  if (detected.intent === "STATION_ETA" && detected.entities.stationCode) {
    const stnCode = detected.entities.stationCode;
    const trainNumber = detected.entities.trainNumber;
    if (!trainNumber) {
      return {
        id,
        role: "assistant",
        timestamp,
        intent: "STATION_ETA",
        content: isHindi
          ? `कृपया बताएं कि आप किस ट्रेन (नंबर या नाम) के **${stnCode}** पहुँचने का समय जानना चाहते हैं? उदाहरण: *"12566 कानपुर कब पहुंचेगी?"*`
          : `Which train are you asking about for arrival at **${stnCode}**? Please include the 5-digit train number or name (e.g., *"When will 12566 reach Kanpur?"*).`,
        suggestedQuestions: isHindi
          ? [`12566 ${stnCode} कब पहुंचेगी?`, "ट्रेन 12566 का रनिंग स्टेटस देखें"]
          : [`When will 12566 reach ${stnCode}?`, "Check running status of train 12566"],
      };
    }

    try {
      const route = await provider.getTrainRoute(trainNumber);
      const stop = route.stops.find((s) => s.station.code === stnCode);
      let liveStatus: TrainStatusResult | null = null;
      try {
        liveStatus = await provider.getTrainStatus(trainNumber);
      } catch {
        liveStatus = null;
      }

      if (!stop) {
        return {
          id,
          role: "assistant",
          timestamp,
          intent: "STATION_ETA",
          content: isHindi
            ? `ट्रेन **${route.trainName} (${trainNumber})** की समय सारणी में **${stnCode}** स्टॉप नहीं मिला।`
            : `Station **${stnCode}** was not found in the scheduled halts for **${route.trainName} (${trainNumber})**.`,
          structuredData: { type: "train_route", trainRoute: route },
        };
      }

      const schArr = stop.scheduledArrival === "START" ? stop.scheduledDeparture : stop.scheduledArrival;
      const liveNote = liveStatus
        ? isHindi
          ? `**लाइव अपडेट (${liveStatus.dataSource}):** वर्तमान देरी **${formatDelayText(liveStatus.delayMinutes, true)}** (अंतिम रिपोर्ट: ${liveStatus.lastReportedStation?.name || "--"})।`
          : `**Live Update (${liveStatus.dataSource}):** Current delay is **${formatDelayText(liveStatus.delayMinutes)}** (Last reported: ${liveStatus.lastReportedStation?.name || "--"}).`
        : isHindi
        ? `**ध्यान दें:** लाइव टेलीमेट्री उपलब्ध न होने के कारण केवल निर्धारित समय सारणी दिखाई जा रही है।`
        : `**Note:** Live telemetry is unavailable, so only the scheduled timetable is shown.`;

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "STATION_ETA",
        content: isHindi
          ? `### 🚉 ${stop.station.name} (${stop.station.code}) — ${route.trainName} (${trainNumber})\n\n- **निर्धारित आगमन:** \`${schArr}\` (दिन ${stop.dayCount})\n- **निर्धारित प्रस्थान:** \`${stop.scheduledDeparture}\`\n\n${liveNote}`
          : `### 🚉 ${stop.station.name} (${stop.station.code}) — ${route.trainName} (${trainNumber})\n\n- **Scheduled Arrival:** \`${schArr}\` (Day ${stop.dayCount})\n- **Scheduled Departure:** \`${stop.scheduledDeparture}\`\n\n${liveNote}`,
        structuredData: liveStatus
          ? { type: "train_status", trainStatus: liveStatus }
          : { type: "train_route", trainRoute: route },
      };
    } catch (err: any) {
      return buildLiveUnavailableReply(trainNumber, "STATION_ETA", err);
    }
  }

  // 3. LIVE TRAIN STATUS & LOCATION
  if (
    detected.intent === "TRAIN_LIVE_STATUS" ||
    (detected.intent === "UNKNOWN" && detected.entities.trainNumber)
  ) {
    const trainNumber = detected.entities.trainNumber!;
    try {
      const status: TrainStatusResult = await provider.getTrainStatus(trainNumber);
      const delayStr = formatDelayText(status.delayMinutes, isHindi);
      const currStation = status.currentStation
        ? `${status.currentStation.name} (${status.currentStation.code})`
        : isHindi
        ? "मध्यवर्ती ब्लॉक सेक्शन"
        : "Intermediate block section";
      const nextStation = status.nextStation
        ? `${status.nextStation.name} (${status.nextStation.code})`
        : `${status.destination.name} (${status.destination.code})`;
      const nextEta = status.nextStation?.expectedArrival || (isHindi ? "आगामी" : "Upcoming");
      const progress = status.progressPercentage || 0;

      const labelText =
        status.freshness === "FIXTURE"
          ? isHindi
            ? "डेमो स्टेटस (सिमुलेटेड)"
            : "Demo Status (Simulated)"
          : status.freshness === "CACHED"
          ? isHindi
            ? "पिछली रिपोर्ट (कैश्ड)"
            : "Cached Report"
          : isHindi
          ? "लाइव स्टेटस"
          : "Live Status";

      let narrative = isHindi
        ? `### 🚆 ${labelText}: ${status.trainName} (${status.trainNumber})\n\n` +
          `**वर्तमान स्थिति:** ट्रेन **${currStation}** पर रिपोर्ट की गई है (**${delayStr}**)।\n\n` +
          `- **प्रस्थान → गंतव्य:** ${status.source.name} (${status.source.code}) → ${status.destination.name} (${status.destination.code})\n` +
          `- **अगला स्टेशन:** **${nextStation}** (अनुमानित आगमन: **${nextEta}**)\n` +
          `- **यात्रा प्रगति:** **${progress}%** पूरी हुई (${status.completedStopsCount}/${status.totalStopsCount} स्टॉप)\n` +
          `- **स्रोत:** ${status.dataSource} (${status.freshness})\n\n`
        : `### 🚆 ${labelText}: ${status.trainName} (${status.trainNumber})\n\n` +
          `**Current Position:** Reported at **${currStation}** (**${delayStr}**).\n\n` +
          `- **Origin → Destination:** ${status.source.name} (${status.source.code}) → ${status.destination.name} (${status.destination.code})\n` +
          `- **Next Station:** **${nextStation}** (Expected: **${nextEta}**)\n` +
          `- **Journey Progress:** **${progress}%** (${status.completedStopsCount} of ${status.totalStopsCount} stops)\n` +
          `- **Source:** ${status.dataSource} (${status.freshness})\n\n`;

      if (typeof status.delayMinutes === "number" && status.delayMinutes >= 180) {
        narrative += isHindi
          ? `> ⚠️ **विलंब सलाह:** ट्रेन 3 घंटे से अधिक लेट है। प्रस्थान से पहले TDR दर्ज करके 100% रिफंड पाया जा सकता है।\n\n`
          : `> ⚠️ **Delay Advisory:** Delayed by over 3 hours. File a TDR before boarding departure for a 100% refund.\n\n`;
      }

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "TRAIN_LIVE_STATUS",
        content: narrative,
        suggestedQuestions: isHindi
          ? [
              `ट्रेन ${trainNumber} का रूट क्या है?`,
              `${trainNumber} का अगला स्टेशन कौन सा है?`,
              `ट्रेन देरी रिफंड नियम समझाइए`,
            ]
          : [
              `What is the route for train ${trainNumber}?`,
              `What is the next station for ${trainNumber}?`,
              `Explain my train delay compensation`,
            ],
        structuredData: {
          type: "train_status",
          trainStatus: status,
          actions: [
            {
              label: isHindi ? `${trainNumber} का पूरा रूट देखें` : `View Full Route for ${trainNumber}`,
              query: isHindi ? `ट्रेन ${trainNumber} का रूट दिखाएं` : `Show route timetable of train ${trainNumber}`,
              variant: "primary",
            },
          ],
        },
      };
    } catch (err: any) {
      return buildLiveUnavailableReply(trainNumber, "TRAIN_LIVE_STATUS", err);
    }
  }

  // 4. NEXT STATION SPECIFIC QUERY
  if (detected.intent === "NEXT_STATION" && detected.entities.trainNumber) {
    const trainNumber = detected.entities.trainNumber;
    try {
      const status = await provider.getTrainStatus(trainNumber);
      const next = status.nextStation;
      const curr = status.currentStation;

      let content = isHindi
        ? `### 🚉 अगला स्टेशन: ${status.trainName} (${status.trainNumber})\n\n`
        : `### 🚉 Next Station for ${status.trainName} (${status.trainNumber})\n\n`;

      if (next) {
        content += isHindi
          ? `अगला निर्धारित स्टेशन **${next.name} (${next.code})** है।\n\n` +
            `- **अनुमानित आगमन (ETA):** **${next.expectedArrival || "--:--"}**\n` +
            `- **निर्धारित आगमन:** **${next.scheduledArrival || "--:--"}**\n` +
            `- **वर्तमान देरी:** **${formatDelayText(status.delayMinutes, true)}**\n`
          : `The next scheduled station is **${next.name} (${next.code})**.\n\n` +
            `- **Expected Arrival:** **${next.expectedArrival || "--:--"}**\n` +
            `- **Scheduled Arrival:** **${next.scheduledArrival || "--:--"}**\n` +
            `- **Current Delay:** **${formatDelayText(status.delayMinutes)}**\n`;

        if (curr) {
          content += isHindi
            ? `- **पिछला रिपोर्ट किया गया स्टेशन:** ${curr.name} (${curr.code})\n`
            : `- **Last Reported Station:** ${curr.name} (${curr.code})\n`;
        }
      } else {
        content += isHindi
          ? `ट्रेन अपने गंतव्य **${status.destination.name} (${status.destination.code})** के करीब है।\n`
          : `The train is approaching its final terminus: **${status.destination.name} (${status.destination.code})**.\n`;
      }

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "NEXT_STATION",
        content,
        suggestedQuestions: isHindi
          ? [`ट्रेन ${trainNumber} अभी कहाँ है?`, `${trainNumber} का पूरा रूट दिखाएं`]
          : [`Where is train ${trainNumber} right now?`, `Show full route of ${trainNumber}`],
        structuredData: { type: "train_status", trainStatus: status },
      };
    } catch (err: any) {
      return buildLiveUnavailableReply(trainNumber, "NEXT_STATION", err);
    }
  }

  // 5. DELAY ANALYSIS
  if (detected.intent === "DELAY_ANALYSIS" && detected.entities.trainNumber) {
    const trainNumber = detected.entities.trainNumber;
    try {
      const status = await provider.getTrainStatus(trainNumber);
      const delay = status.delayMinutes;

      let content = isHindi
        ? `### ⏱️ देरी विश्लेषण: ${status.trainName} (${status.trainNumber})\n\n`
        : `### ⏱️ Delay Analysis: ${status.trainName} (${status.trainNumber})\n\n`;

      if (delay === null || delay === undefined) {
        content += isHindi
          ? `ट्रेन ${trainNumber} के लिए वर्तमान में **देरी का डेटा उपलब्ध नहीं** है। कृपया प्रदाता से नवीनतम अपडेट की प्रतीक्षा करें।`
          : `Live delay minutes are **currently unavailable** from the upstream feed for train ${trainNumber}.`;
      } else if (delay <= 0) {
        content += isHindi
          ? `ट्रेन ${trainNumber} वर्तमान में **समय पर** (${formatDelayText(delay, true)}) चल रही है।\n\n- **वर्तमान स्टेशन:** ${status.currentStation?.name || "--"}\n`
          : `Train ${trainNumber} is currently running **on time** (${formatDelayText(delay)}).\n\n- **Current Station:** ${status.currentStation?.name || "--"}\n`;
      } else {
        content += isHindi
          ? `ट्रेन ${trainNumber} वर्तमान में **${delay} मिनट की देरी** से चल रही है।\n\n- **अंतिम रिपोर्ट:** ${status.lastReportedStation?.name || "--"}\n`
          : `Train ${trainNumber} is currently **delayed by ${delay} minutes**.\n\n- **Last Reported At:** ${status.lastReportedStation?.name || "--"}\n`;
      }

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "DELAY_ANALYSIS",
        content,
        suggestedQuestions: isHindi
          ? [`ट्रेन ${trainNumber} अभी कहाँ है?`, `${trainNumber} का पूरा रूट दिखाएं`]
          : [`Where is train ${trainNumber} right now?`, `Show full route of ${trainNumber}`],
        structuredData: { type: "train_status", trainStatus: status },
      };
    } catch (err: any) {
      return buildLiveUnavailableReply(trainNumber, "DELAY_ANALYSIS", err);
    }
  }

  // 6. ROUTE / TIMETABLE
  if (detected.intent === "ROUTE_TIMETABLE" && detected.entities.trainNumber) {
    const trainNumber = detected.entities.trainNumber;
    try {
      const route: TrainRouteResult = await provider.getTrainRoute(trainNumber);
      let content = isHindi
        ? `### 🗺️ रूट समय सारणी: ${route.trainName} (${route.trainNumber})\n\n` +
          `- **प्रस्थान:** ${route.source.name} (${route.source.code})\n` +
          `- **गंतव्य:** ${route.destination.name} (${route.destination.code})\n` +
          `- **कुल दूरी:** ${route.totalDistanceKm} किमी (${route.stops.length} स्टॉप)\n\n` +
          `**प्रमुख स्टेशन व समय:**\n`
        : `### 🗺️ Route Timetable: ${route.trainName} (${route.trainNumber})\n\n` +
          `- **Source:** ${route.source.name} (${route.source.code})\n` +
          `- **Destination:** ${route.destination.name} (${route.destination.code})\n` +
          `- **Total Distance:** ${route.totalDistanceKm} km (${route.stops.length} stops)\n\n` +
          `**Key Stations & Timings:**\n`;

      for (const stop of route.stops.slice(0, 8)) {
        const halt = stop.haltMinutes ? `(${stop.haltMinutes}m halt)` : "";
        content += `- **${stop.station.name} (${stop.station.code})**: Arr \`${stop.scheduledArrival}\`, Dep \`${stop.scheduledDeparture}\` ${halt}\n`;
      }
      if (route.stops.length > 8) {
        content += isHindi
          ? `- *...और ${route.stops.length - 8} अन्य स्टेशन नीचे कार्ड में देखें*\n`
          : `- *...and ${route.stops.length - 8} more stations in the route card below*\n`;
      }

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "ROUTE_TIMETABLE",
        content,
        suggestedQuestions: isHindi
          ? [`ट्रेन ${trainNumber} अभी कहाँ है?`, `क्या ट्रेन ${trainNumber} लेट है?`]
          : [`Where is train ${trainNumber} right now?`, `Is train ${trainNumber} running late?`],
        structuredData: {
          type: "train_route",
          trainRoute: route,
        },
      };
    } catch {
      return {
        id,
        role: "assistant",
        timestamp,
        intent: "ROUTE_TIMETABLE",
        content: isHindi
          ? `ट्रेन **${trainNumber}** की समय सारणी प्राप्त नहीं हो सकी। कृपया नंबर जांचें।`
          : `I could not load the route timetable for train **${trainNumber}**. Please verify the train number.`,
        suggestedQuestions: defaultSuggestedQuestions,
      };
    }
  }

  // 7. TRAIN GENERAL INFO
  if (detected.intent === "TRAIN_INFO" && detected.entities.trainNumber) {
    const trainNumber = detected.entities.trainNumber;
    try {
      const info: TrainLookupResult = await provider.lookupTrain(trainNumber);
      const content = isHindi
        ? `### 📋 ट्रेन जानकारी: ${info.trainName} (${info.trainNumber})\n\n- **प्रस्थान:** ${info.source} (${info.sourceCode || ""})\n- **गंतव्य:** ${info.destination} (${info.destinationCode || ""})\n\nक्या आप इसका रनिंग स्टेटस या पूरा रूट देखना चाहते हैं?`
        : `### 📋 Train Information: ${info.trainName} (${info.trainNumber})\n\n- **Origin:** ${info.source} (${info.sourceCode || ""})\n- **Destination:** ${info.destination} (${info.destinationCode || ""})\n\nWould you like to check its live running status or station schedule?`;

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "TRAIN_INFO",
        content,
        structuredData: {
          type: "train_info",
          trainInfo: info,
          actions: [
            {
              label: isHindi ? `${trainNumber} का लाइव स्टेटस देखें` : `Check Live Status for ${trainNumber}`,
              query: isHindi ? `ट्रेन ${trainNumber} का रनिंग स्टेटस देखें` : `Check running status of train ${trainNumber}`,
              variant: "primary",
            },
            {
              label: isHindi ? `रूट के स्टॉप देखें` : `View Route Stops`,
              query: isHindi ? `ट्रेन ${trainNumber} का रूट दिखाएं` : `Show route of train ${trainNumber}`,
              variant: "secondary",
            },
          ],
        },
      };
    } catch {
      return {
        id,
        role: "assistant",
        timestamp,
        intent: "TRAIN_INFO",
        content: isHindi
          ? `ट्रेन **${trainNumber}** रेलवे डेटाबेस में नहीं मिली।`
          : `Train **${trainNumber}** was not found in the railway database.`,
        suggestedQuestions: defaultSuggestedQuestions,
      };
    }
  }

  // 8. BETWEEN STATIONS
  if (
    detected.intent === "BETWEEN_STATIONS" &&
    detected.entities.sourceStation &&
    detected.entities.destinationStation &&
    typeof provider.getTrainsBetweenStations === "function"
  ) {
    const src = detected.entities.sourceStation;
    const dest = detected.entities.destinationStation;
    try {
      const trainsList = await provider.getTrainsBetweenStations(src, dest);
      if (trainsList.length === 0) {
        return {
          id,
          role: "assistant",
          timestamp,
          intent: "BETWEEN_STATIONS",
          content: isHindi
            ? `**${src}** और **${dest}** के बीच हमारे कैटलॉग में सीधी ट्रेन नहीं मिली। कृपया [IRCTC](https://www.irctc.co.in/nget/train-search) पर जांचें।`
            : `No direct trains found between **${src}** and **${dest}** in our scheduled catalog. Check [IRCTC](https://www.irctc.co.in/nget/train-search) for full availability.`,
          suggestedQuestions: defaultSuggestedQuestions,
        };
      }

      let content = isHindi
        ? `### 🛤️ ${src} और ${dest} के बीच ट्रेनें (समय सारणी)\n\nइस रूट पर **${trainsList.length} ट्रेनें** मिली हैं:\n\n`
        : `### 🛤️ Trains Between ${src} and ${dest} (Scheduled Timetable)\n\nFound **${trainsList.length} trains** on this corridor:\n\n`;

      for (const t of trainsList.slice(0, 6)) {
        content += `- **${t.trainNumber} — ${t.trainName}** | Dep \`${t.fromDepartureTime}\` → Arr \`${t.toArrivalTime}\` (${t.durationFormatted})\n`;
      }

      return {
        id,
        role: "assistant",
        timestamp,
        intent: "BETWEEN_STATIONS",
        content,
        suggestedQuestions: trainsList.slice(0, 3).map((t) =>
          isHindi
            ? `ट्रेन ${t.trainNumber} का रनिंग स्टेटस देखें`
            : `Check running status of train ${t.trainNumber}`
        ),
        structuredData: {
          type: "between_stations",
          betweenTrains: trainsList.slice(0, 6),
        },
      };
    } catch {
      return {
        id,
        role: "assistant",
        timestamp,
        intent: "BETWEEN_STATIONS",
        content: isHindi
          ? `**${src}** और **${dest}** के बीच ट्रेनें लोड नहीं हो सकीं।`
          : `I could not search direct trains between **${src}** and **${dest}** right now.`,
        suggestedQuestions: defaultSuggestedQuestions,
      };
    }
  }

  // 9. RAILWAY FAQ (General Guidance)
  const faqEntry = findFAQByQuery(message);
  if (faqEntry) {
    let content = `### 📘 ${faqEntry.title} *(General Railway Guidance)*\n\n${faqEntry.summary}\n\n`;
    for (const d of faqEntry.details) {
      content += `- ${d}\n`;
    }
    if (faqEntry.tips && faqEntry.tips.length > 0) {
      content += `\n**💡 Pro-Tips:**\n`;
      for (const tip of faqEntry.tips) {
        content += `- ${tip}\n`;
      }
    }

    return {
      id,
      role: "assistant",
      timestamp,
      intent: "RAILWAY_FAQ",
      content,
      suggestedQuestions: faqEntry.suggestedFollowUps || defaultSuggestedQuestions,
      structuredData: {
        type: "faq",
        faqTopic: faqEntry,
      },
    };
  }

  // 10. GENERAL JOURNEY ASSISTANCE / FALLBACK
  return {
    id,
    role: "assistant",
    timestamp,
    intent: "JOURNEY_ASSISTANCE",
    content: isHindi
      ? `मैं आपकी भारतीय रेलवे यात्रा में सहायता के लिए यहाँ हूँ!\n\nआप मुझसे पूछ सकते हैं:\n- **किसी भी ट्रेन को नंबर या नाम से ट्रैक करें** (उदा. *"12566 कहाँ है?"*, *"बिहार संपर्क क्रांति कितनी लेट है?"*)\n- **रूट व स्टॉप की समय सारणी देखें** (उदा. *"12002 का रूट दिखाएं"*)\n- **स्टेशनों के बीच ट्रेनें खोजें** (उदा. *"दिल्ली से दरभंगा जाने वाली ट्रेन बताओ"*)\n- **रेलवे नियम** (तत्काल समय, आरक्षण चार्ट, 3 घंटे देरी रिफंड TDR)`
      : `I am here to assist your Indian Railway journey!\n\nYou can ask me to:\n- **Track any train by number or name** (e.g., *"Where is train 12566?"*, *"12566 abhi kaha hai?"*)\n- **Check delays & ETAs** (e.g., *"Bihar Sampark Kranti kitni late hai?"*)\n- **Find trains between stations** (e.g., *"Delhi se Darbhanga jane wali train batao"*)\n- **General Indian Railway rules** (Tatkal timings, chart preparation, TDR delay refunds)`,
    suggestedQuestions: defaultSuggestedQuestions,
  };
}
