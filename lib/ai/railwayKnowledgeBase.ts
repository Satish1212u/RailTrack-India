export interface FAQEntry {
  id: string;
  keywords: string[];
  title: string;
  category: string;
  summary: string;
  details: string[];
  tips?: string[];
  suggestedFollowUps?: string[];
}

export const RAILWAY_KNOWLEDGE_BASE: FAQEntry[] = [
  {
    id: "delay-rules",
    keywords: [
      "delay",
      "delayed",
      "late",
      "refund",
      "tdr",
      "compensation",
      "running late",
      "3 hours",
      "delay rules",
      "देरी",
      "लेट",
      "रिफंड",
      "टीडीआर",
      "3 घंटे",
      "विलंब",
    ],
    title: "Train Delay & Refund (TDR) Rules",
    category: "Refunds & Delays",
    summary:
      "If an Indian Railway train is delayed by more than 3 hours at your boarding station, you are entitled to a 100% full refund without cancellation charges by filing a TDR before actual train departure.",
    details: [
      "**3-Hour Rule:** If your train is running late by 3 hours or more from its scheduled departure at your boarding station, passengers can cancel tickets for a full refund with zero cancellation charges.",
      "**Filing TDR:** You must file a Ticket Deposit Receipt (TDR) online on IRCTC or at the station counter before the train actually departs from your boarding station.",
      "**Connecting Train Delay:** If you miss a connecting train because your first train was delayed, a full refund for the untraveled portion is granted provided both tickets are linked under PNR linking.",
      "**AC Failure:** If the AC in 1A/2A/3A/CC coaches fails during journey, passengers receive a difference of fare refund (AC fare minus Sleeper fare) by obtaining an AC failure certificate from the TTE.",
    ],
    tips: [
      "Always check live running status before leaving for the station.",
      "Do NOT cancel tickets normally if the train is >3 hours late; choose the 'Train Running Late by >3 Hours' reason in TDR for full refund.",
    ],
    suggestedFollowUps: [
      "Check running status of train 12566",
      "How does Tatkal booking work?",
      "When is the reservation chart prepared?",
    ],
  },
  {
    id: "chart-preparation",
    keywords: [
      "chart",
      "chart preparation",
      "charting",
      "when chart is made",
      "second chart",
      "final chart",
      "chart prepared",
      "चार्ट",
      "चार्ट कब बनता है",
      "आरक्षण चार्ट",
    ],
    title: "Reservation Chart Preparation Timings",
    category: "Ticketing & Charts",
    summary:
      "Indian Railways prepares reservation charts in two stages: the First Chart is finalized 4 hours before scheduled departure, and the Second (Final) Chart is prepared 30 minutes before departure.",
    details: [
      "**First Charting:** Generated at least 4 hours before the scheduled train departure from the originating station. For early morning trains (departing before 06:00 AM), the first chart is prepared at 20:00 (8:00 PM) the previous evening.",
      "**Second (Final) Charting:** Prepared 30 minutes before the actual departure of the train. Current booking counters and online current booking remain open until the second chart is generated.",
      "**Waitlist Confirmation:** Waiting list passengers can know their confirmed seat/coach number only after the chart is prepared.",
      "**Unoccupied Seats:** Any seats that become vacant due to last-minute cancellations are made available in current booking or allocated by the TTE to RAC/Waitlisted passengers.",
    ],
    tips: [
      "If your ticket is on Waiting List after the second chart, e-tickets are automatically cancelled and refunded.",
      "Physical counter waitlist tickets can still board general unreserved coaches, but NOT reserved AC/Sleeper coaches.",
    ],
    suggestedFollowUps: [
      "What is the difference between RAC and Waiting List?",
      "How to book Tatkal tickets?",
      "Check running status of train 12951",
    ],
  },
  {
    id: "tatkal-rules",
    keywords: [
      "tatkal",
      "premium tatkal",
      "tatkal booking",
      "tatkal timing",
      "tatkal time",
      "emergency ticket",
      "last minute booking",
      "तत्काल",
      "तत्काल टिकट",
      "तत्काल बुकिंग",
      "तत्काल का समय",
    ],
    title: "Tatkal & Premium Tatkal Booking Guidelines",
    category: "Booking & Quotas",
    summary:
      "Tatkal booking opens 1 day prior to the train journey date from the originating station at 10:00 AM for AC classes and 11:00 AM for Non-AC classes.",
    details: [
      "**AC Classes (1A, 2A, 3A, 3E, CC, EC):** Booking opens at 10:00 AM IST one day in advance of train origin departure.",
      "**Non-AC Classes (SL, 2S):** Booking opens at 11:00 AM IST one day in advance.",
      "**Refund Policy:** No refund is granted on confirmed Tatkal tickets upon cancellation, except in cases of train cancellation, train running late by >3 hours, or route diversion.",
      "**Premium Tatkal (PT):** Operates on dynamic pricing where fare increases with demand. No concessions or waitlist tickets are allowed in Premium Tatkal.",
    ],
    tips: [
      "Save passenger master lists on IRCTC prior to 09:55 AM for lightning-fast auto-fill.",
      "Keep payment options like UPI or net banking ready to avoid gateway timeouts.",
    ],
    suggestedFollowUps: [
      "When is the reservation chart prepared?",
      "What are the coach class codes?",
      "Explain train delay refund rules",
    ],
  },
  {
    id: "rac-wl-rules",
    keywords: [
      "rac",
      "waiting list",
      "wl",
      "gnwl",
      "rlwl",
      "pqwl",
      "tqwl",
      "confirmation chances",
      "can rac travel",
      "आरएसी",
      "वेटिंग",
      "वेटिंग लिस्ट",
      "आरएसी सीट",
    ],
    title: "RAC vs. Waiting List Types & Boarding Rules",
    category: "Seat Allocation",
    summary:
      "RAC (Reservation Against Cancellation) passengers are guaranteed travel with a shared berth. Waiting List passengers cannot board reserved coaches if their status remains WL after charting.",
    details: [
      "**RAC (Reservation Against Cancellation):** You get confirmed boarding rights and a shared Side-Lower seat. If any confirmed passenger cancels or doesn't turn up, RAC upgrades to a full berth.",
      "**GNWL (General Waiting List):** Highest confirmation probability. Applies when starting near the originating station and traveling to or near the destination.",
      "**RLWL (Remote Location Waiting List):** Issued for intermediate stations. Slower confirmation rate because it has a smaller dedicated quota.",
      "**PQWL (Pooled Quota Waiting List):** Shared by several small intermediate stations; lower confirmation priority than GNWL.",
      "**TQWL (Tatkal Waiting List):** Does not get upgraded from general cancellation. Confirmed only when another Tatkal passenger cancels.",
    ],
    tips: [
      "If you hold an online e-ticket with WL status after final charting, you cannot board reserved coaches; IRCTC will auto-refund the fare.",
      "Two RAC passengers share one side-lower berth, converted into two sitting seats for daytime/night travel.",
    ],
    suggestedFollowUps: [
      "When is the final chart prepared?",
      "What is the 3-hour train delay rule?",
      "Check live status of train 12002",
    ],
  },
  {
    id: "coach-classes",
    keywords: [
      "coach",
      "classes",
      "1a",
      "2a",
      "3a",
      "3e",
      "sl",
      "cc",
      "ec",
      "vande bharat class",
      "first ac",
      "sleeper",
    ],
    title: "Indian Railways Coach Classifications Explained",
    category: "Coaches & Classes",
    summary:
      "Indian Railways features multiple travel classes from budget Sleeper (SL) to ultra-premium First AC (1A) and Executive Chair Car (EC).",
    details: [
      "**1A (First Class AC):** Lockable 2-berth (Coupe) or 4-berth (Cabin) compartments, personalized service, bedding included.",
      "**2A (AC 2-Tier):** 4 berths inside each bay + 2 side berths, privacy curtains, reading lights, bedding included.",
      "**3A (AC 3-Tier):** 6 berths inside each bay + 2 side berths (Side Lower & Side Upper), air-conditioned, bedding provided.",
      "**3E (3 AC Economy):** High-capacity 3-tier AC coaches with modular air vents, USB charging, and slightly narrower middle berths.",
      "**CC (AC Chair Car):** 3x2 seating arrangement with reclining seats, popular in Shatabdi and Intercity Expresses.",
      "**EC (Executive Chair Car):** 2x2 spacious seating with rotating seats in Vande Bharat Express and Tejas.",
      "**SL (Sleeper Class):** Non-air-conditioned 3-tier berths with open windows, standard budget travel class.",
    ],
    tips: [
      "Bedding (sheets, blanket, pillow) is included in ticket price for 1A, 2A, 3A, and 3E.",
      "For daytime journeys under 6 hours, CC (Chair Car) provides superior comfort at cost-effective fares.",
    ],
    suggestedFollowUps: [
      "Check running status of train 22436",
      "How to file TDR for delayed train?",
      "Explain Tatkal rules",
    ],
  },
  {
    id: "gps-tracking",
    keywords: [
      "how tracking works",
      "gps",
      "live status accuracy",
      "where is my train",
      "ntes",
      "real time location",
      "delay calculation",
    ],
    title: "How Live Train Tracking Works in India",
    category: "Technology & Tracking",
    summary:
      "RailTrack India combines Real-time Train Information System (RTIS) satellite GPS feeds, station master departure relays, and cellular telemetry from locos to track trains with precision.",
    details: [
      "**RTIS (ISRO GAGAN Satellite GPS):** Over 6,000 electric and diesel locomotives in Indian Railways are fitted with ISRO satellite GPS chips reporting exact location and speed every 30 seconds.",
      "**NTES (National Train Enquiry System):** Station control logs train entry and departure at electronic relay interlockings.",
      "**Block Section Tracking:** Trains move between fixed signal blocks. When a train clears a block, the signal system updates the next station ETA automatically.",
      "**ETA Computation:** ETAs are projected using permissible sectional speed, remaining distance, and active speed restrictions (caution orders).",
    ],
    tips: [
      "Trains may appear stationary while halted at outer signals awaiting platform clearance.",
      "A train with 0 minutes delay is classified as 'On Time'; delays under 15 minutes are considered operational minor delays.",
    ],
    suggestedFollowUps: [
      "Check running status of train 12566",
      "Check running status of train 12951",
      "What is the next station for my train?",
    ],
  },
];

export function findFAQByQuery(query: string): FAQEntry | null {
  const clean = query.toLowerCase();
  let bestMatch: FAQEntry | null = null;
  let highestScore = 0;

  for (const entry of RAILWAY_KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (clean.includes(kw)) {
        score += kw.length;
      }
    }
    if (score > highestScore && score >= 3) {
      highestScore = score;
      bestMatch = entry;
    }
  }

  return bestMatch;
}
