/**
 * Indian Standard Time (Asia/Kolkata, UTC+05:30) Journey Date & Timezone Engine
 */

export const IST_TIMEZONE = "Asia/Kolkata";
export const IST_OFFSET_MS = 330 * 60 * 1000;

export interface ISTDateParts {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  isoDate: string; // YYYY-MM-DD
  timeHHmm: string; // HH:mm
  weekday: string; // Mon, Tue, ...
  epochMs: number;
}

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function parseCalendarDate(
  dateStr: string
): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (
    utc.getUTCFullYear() !== y ||
    utc.getUTCMonth() !== m - 1 ||
    utc.getUTCDate() !== d
  ) {
    return null;
  }
  return { year: y, month: m, day: d };
}

export function getISTNowParts(now: Date = new Date()): ISTDateParts {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const seconds = shifted.getUTCSeconds();
  const isoDate = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const timeHHmm = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  const weekday = WEEKDAY_NAMES[shifted.getUTCDay()];
  return {
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    isoDate,
    timeHHmm,
    weekday,
    epochMs: now.getTime(),
  };
}

export function getISTTodayDate(now: Date = new Date()): string {
  return getISTNowParts(now).isoDate;
}

export function addDaysIST(baseIsoDate: string, deltaDays: number): string {
  const parsed = parseCalendarDate(baseIsoDate);
  if (!parsed) return getISTTodayDate();
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  return `${String(utc.getUTCFullYear()).padStart(4, "0")}-${String(utc.getUTCMonth() + 1).padStart(2, "0")}-${String(utc.getUTCDate()).padStart(2, "0")}`;
}

export function getISTDateOffset(offsetDays: number, now: Date = new Date()): string {
  return addDaysIST(getISTTodayDate(now), offsetDays);
}

export function getWeekdayForISTDate(isoDate: string): string | null {
  const parsed = parseCalendarDate(isoDate);
  if (!parsed) return null;
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return WEEKDAY_NAMES[utc.getUTCDay()];
}

export function istDateTimeToEpochMs(isoDate: string, hhmm: string): number | null {
  const parsed = parseCalendarDate(isoDate);
  if (!parsed) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return Date.UTC(parsed.year, parsed.month - 1, parsed.day, h, m, 0, 0) - IST_OFFSET_MS;
}

export function formatISTTime(isoOrTime?: string | null): string {
  if (!isoOrTime) return "--:--";
  const trimmed = String(isoOrTime).trim();
  if (!trimmed || trimmed === "--:--") return "--:--";
  if (trimmed === "START" || trimmed === "END") return trimmed;
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return trimmed.slice(0, 5);
  }
  if (trimmed.includes("T")) {
    const ms = Date.parse(trimmed);
    if (!Number.isFinite(ms)) return "--:--";
    return new Date(ms).toLocaleTimeString("en-GB", {
      timeZone: IST_TIMEZONE,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }
  return trimmed;
}

/**
 * Given a passenger's boarding date (YYYY-MM-DD in IST) and the stop's dayCount (1-based),
 * computes the train's origin start date (YYYY-MM-DD in IST).
 */
export function computeOriginDateFromBoarding(
  boardingDate: string,
  stopDayCount: number
): string {
  const safeDay = Math.max(1, Math.floor(stopDayCount || 1));
  return addDaysIST(boardingDate, -(safeDay - 1));
}

export function parseDurationMinutes(durationFormatted?: string): number {
  if (!durationFormatted) return 24 * 60;
  const hMatch = /(\d+)\s*h/i.exec(durationFormatted);
  const mMatch = /(\d+)\s*m/i.exec(durationFormatted);
  const hours = hMatch ? Number(hMatch[1]) : 0;
  const mins = mMatch ? Number(mMatch[1]) : 0;
  const total = hours * 60 + mins;
  return total > 0 ? total : 24 * 60;
}

export type JourneyWindowAssessment =
  | "FUTURE"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "DOES_NOT_RUN"
  | "UNKNOWN";

export function assessJourneyDateWindow(params: {
  originDate: string;
  departureHHmm?: string;
  durationFormatted?: string;
  operatingDays?: string[];
  now?: Date;
}): JourneyWindowAssessment {
  const { originDate, departureHHmm, durationFormatted, operatingDays, now = new Date() } = params;
  const parsed = parseCalendarDate(originDate);
  if (!parsed) return "UNKNOWN";

  if (operatingDays && operatingDays.length > 0 && !operatingDays.includes("Daily")) {
    const weekday = getWeekdayForISTDate(originDate);
    if (weekday && !operatingDays.some((d) => d.toLowerCase().startsWith(weekday.toLowerCase()))) {
      return "DOES_NOT_RUN";
    }
  }

  const startMs =
    istDateTimeToEpochMs(originDate, departureHHmm && /^\d{2}:\d{2}$/.test(departureHHmm) ? departureHHmm : "00:00");
  if (startMs === null) return "UNKNOWN";

  const nowMs = now.getTime();
  // Future journey if departure hasn't started yet (allow 10 min pre-departure window)
  if (startMs - nowMs > 10 * 60 * 1000) {
    return "FUTURE";
  }

  const durationMs = parseDurationMinutes(durationFormatted) * 60 * 1000;
  // Consider journey completed if scheduled end + 18h delay buffer has elapsed
  if (nowMs > startMs + durationMs + 18 * 60 * 60 * 1000) {
    return "COMPLETED";
  }

  return "IN_PROGRESS";
}

export function computeObservationFreshness(
  observedAt?: string | null,
  providerFreshnessState?: string | null,
  now: Date = new Date()
): {
  freshness: "LIVE" | "CACHED";
  ageMinutes: number | null;
  isStale: boolean;
} {
  if (!observedAt) {
    return { freshness: "CACHED", ageMinutes: null, isStale: true };
  }
  const ms = Date.parse(observedAt);
  if (!Number.isFinite(ms)) {
    return { freshness: "CACHED", ageMinutes: null, isStale: true };
  }
  const ageMs = now.getTime() - ms;
  const ageMinutes = Math.max(0, Math.round(ageMs / 60000));
  const stateUpper = providerFreshnessState?.toUpperCase();
  const isProviderLive = !stateUpper || stateUpper === "LIVE";
  const isFresh = isProviderLive && ageMs >= -60_000 && ageMs <= 10 * 60 * 1000;
  return {
    freshness: isFresh ? "LIVE" : "CACHED",
    ageMinutes,
    isStale: !isFresh,
  };
}
