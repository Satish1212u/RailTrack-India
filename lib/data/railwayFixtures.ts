import {
  StationReference,
  RouteStop,
} from "@/types/railway";
import { VERIFIED_SCHEDULES } from "./verifiedSchedules";
import { getStationFromCatalog } from "./catalog";

export const STATIONS_DATABASE: Record<string, StationReference> = Object.fromEntries(
  [
    "NDLS", "MMCT", "BVI", "ST", "BRC", "RTM", "KOTA", "AGC", "GWL", "VGLJ",
    "BPL", "RKMP", "CNB", "PRYJ", "BSB", "HWH", "CSMT", "SBC", "MAS", "PUNE",
    "DBG", "LLP", "AII", "BDTS", "ASH", "GD", "GKP", "CPR", "MFP", "SPJ",
    "ON", "BNZ", "DEOS", "SV", "SEE", "HJP", "KPGM", "ANVT", "RJPB", "PNBE",
    "DDU", "ASN", "JSME", "DHN", "GAYA", "TVC", "MTJ", "BINA",
  ]
    .map((code) => getStationFromCatalog(code))
    .filter((s): s is StationReference => Boolean(s))
    .map((s) => [s.code, s])
);

export interface TrainFixtureDefinition {
  trainNumber: string;
  trainName: string;
  type: string;
  source: StationReference;
  destination: StationReference;
  totalDistanceKm: number;
  totalDurationFormatted: string;
  operatingDays: string[];
  classes: string[];
  stops: RouteStop[];
  mockRunningState: {
    currentStopIndex: number;
    delayMinutes: number;
    state: "RUNNING" | "ON_TIME" | "DELAYED" | "COMPLETED";
  };
}

const DEMO_STATES: Record<
  string,
  { currentStopIndex: number; delayMinutes: number; state: "RUNNING" | "ON_TIME" | "DELAYED" | "COMPLETED" }
> = {
  "12951": { currentStopIndex: 3, delayMinutes: 12, state: "RUNNING" },
  "12952": { currentStopIndex: 1, delayMinutes: 0, state: "ON_TIME" },
  "12002": { currentStopIndex: 3, delayMinutes: 5, state: "RUNNING" },
  "22436": { currentStopIndex: 1, delayMinutes: 0, state: "ON_TIME" },
  "12301": { currentStopIndex: 7, delayMinutes: 24, state: "DELAYED" },
  "12566": { currentStopIndex: 4, delayMinutes: 14, state: "DELAYED" },
  "15565": { currentStopIndex: 17, delayMinutes: 10, state: "RUNNING" },
  "12996": { currentStopIndex: 3, delayMinutes: 0, state: "ON_TIME" },
};

function addMinutesToHHmm(hhmm: string, deltaMinutes: number): string {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return hhmm;
  const [h, m] = hhmm.split(":").map(Number);
  const total = ((h * 60 + m + deltaMinutes) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function buildFixtureStops(stops: RouteStop[], currentStopIndex: number, delayMinutes: number): RouteStop[] {
  return stops.map((stop, idx) => {
    const isCompleted = idx < currentStopIndex;
    const isCurrent = idx === currentStopIndex;
    const stopDelay = isCompleted ? Math.max(0, Math.round(delayMinutes * 0.7)) : delayMinutes;
    const status = isCurrent ? "CURRENT" : isCompleted ? "COMPLETED" : "UPCOMING";

    return {
      ...stop,
      delayMinutes: stopDelay,
      status,
      actualArrival:
        stop.scheduledArrival === "START"
          ? "START"
          : isCompleted || isCurrent
          ? addMinutesToHHmm(stop.scheduledArrival, stopDelay)
          : null,
      expectedArrival:
        stop.scheduledArrival === "START"
          ? "START"
          : addMinutesToHHmm(stop.scheduledArrival, stopDelay),
      actualDeparture:
        stop.scheduledDeparture === "END"
          ? null
          : isCompleted
          ? addMinutesToHHmm(stop.scheduledDeparture, stopDelay)
          : null,
      expectedDeparture:
        stop.scheduledDeparture === "END"
          ? "END"
          : addMinutesToHHmm(stop.scheduledDeparture, stopDelay),
    };
  });
}

export const TRAINS_FIXTURES: Record<string, TrainFixtureDefinition> = Object.fromEntries(
  Object.entries(DEMO_STATES).map(([num, mockRunningState]) => {
    const sched = VERIFIED_SCHEDULES[num];
    return [
      num,
      {
        trainNumber: sched.trainNumber,
        trainName: sched.trainName,
        type: sched.type,
        source: sched.source,
        destination: sched.destination,
        totalDistanceKm: sched.totalDistanceKm,
        totalDurationFormatted: sched.totalDurationFormatted,
        operatingDays: sched.operatingDays,
        classes: sched.classes,
        mockRunningState,
        stops: buildFixtureStops(
          sched.stops,
          mockRunningState.currentStopIndex,
          mockRunningState.delayMinutes
        ),
      },
    ];
  })
);
