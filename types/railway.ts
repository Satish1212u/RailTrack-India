/**
 * Core Domain Types for RailTrack India
 */

export type TrainRunningState =
  | "RUNNING"
  | "ON_TIME"
  | "DELAYED"
  | "COMPLETED"
  | "CANCELLED"
  | "DIVERTED"
  | "RESCHEDULED"
  | "NOT_STARTED";

export type DataFreshness = "LIVE" | "CACHED" | "TIMETABLE" | "FIXTURE";

export type StationStopStatus = "COMPLETED" | "CURRENT" | "UPCOMING" | "SKIPPED";

export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export interface StationReference {
  code: string;
  name: string;
  state?: string;
  zone?: string;
  coordinates?: GeoCoordinate;
}

export interface RouteStop {
  stopNumber: number;
  station: StationReference;
  scheduledArrival: string; // HH:mm or "START"
  actualArrival?: string | null;
  expectedArrival?: string | null;
  scheduledDeparture: string; // HH:mm or "END"
  actualDeparture?: string | null;
  expectedDeparture?: string | null;
  delayMinutes: number | null;
  platform?: string | null;
  distanceKm: number;
  dayCount: number;
  status: StationStopStatus;
  isHalt: boolean;
  haltMinutes?: number;
}

export interface TrainStatusResult {
  trainNumber: string;
  trainName: string;
  source: StationReference;
  destination: StationReference;
  runningState: TrainRunningState;
  delayMinutes: number | null;
  delayKnown?: boolean;
  currentStation?: {
    code: string;
    name: string;
    arrivalTime?: string | null;
    departureTime?: string | null;
    delayMinutes: number | null;
    platform?: string | null;
    isDeparted: boolean;
  } | null;
  previousStation?: StationReference | null;
  nextStation?: {
    code: string;
    name: string;
    scheduledArrival: string;
    expectedArrival: string;
    delayMinutes: number | null;
    platform?: string | null;
    distanceRemainingKm?: number;
  } | null;
  lastReportedStation?: {
    code: string;
    name: string;
    reportedAt: string;
    delayMinutes: number | null;
    status: string;
  } | null;
  journeyDate: string; // YYYY-MM-DD (origin start date)
  startDate?: string;
  boardingDate?: string;
  completedStopsCount: number;
  totalStopsCount: number;
  progressPercentage: number;
  distanceCoveredKm?: number;
  totalDistanceKm?: number;
  lastUpdated: string; // ISO timestamp
  observationAgeMinutes?: number | null;
  freshness: DataFreshness;
  dataSource: string;
  isEstimatedLocation: boolean;
  cancellationNotice?: string | null;
  diversionNotice?: string | null;
  rescheduledNotice?: string | null;
  liveStops?: RouteStop[];
}

export interface TrainRouteResult {
  trainNumber: string;
  trainName: string;
  source: StationReference;
  destination: StationReference;
  totalDistanceKm: number;
  totalDurationFormatted: string;
  operatingDays: string[]; // e.g. ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  classesAvailable: string[]; // e.g. ["1A", "2A", "3A", "SL"]
  stops: RouteStop[];
  lastUpdated: string;
  freshness: DataFreshness;
  dataSource?: string;
}

export interface TrainScheduleResult {
  trainNumber: string;
  trainName: string;
  source: StationReference;
  destination: StationReference;
  departureTime: string;
  arrivalTime: string;
  durationFormatted: string;
  runningDays: string[];
  classes: string[];
  stopsCount: number;
}

export interface TrainSearchResult {
  trainNumber: string;
  trainName: string;
  source: StationReference;
  destination: StationReference;
  type?: string;
  runningDays?: string[];
  departureTime?: string;
  arrivalTime?: string;
  durationFormatted?: string;
}

export interface StationSearchResult {
  code: string;
  name: string;
  state?: string;
  zone?: string;
  coordinates?: GeoCoordinate;
}

export interface LiveStationTrainItem {
  trainNumber: string;
  trainName: string;
  origin: StationReference;
  destination: StationReference;
  scheduledTime: string; // HH:mm
  expectedTime: string; // HH:mm
  delayMinutes: number | null;
  platform?: string | null;
  type: "ARRIVAL" | "DEPARTURE";
  status: "ON_TIME" | "DELAYED" | "CANCELLED" | "ARRIVED" | "DEPARTED" | "SCHEDULED";
}

export interface StationBoardResult {
  station: StationReference;
  timeWindowHours: number;
  trains: LiveStationTrainItem[];
  lastUpdated: string;
  freshness: DataFreshness;
  dataSource?: string;
}

export interface TrainsBetweenResult {
  trainNumber: string;
  trainName: string;
  source: StationReference;
  destination: StationReference;
  fromStationCode?: string;
  toStationCode?: string;
  fromDepartureTime: string;
  toArrivalTime: string;
  durationFormatted: string;
  runningDays: string[];
  classes: string[];
  type?: string;
  freshness?: DataFreshness;
}

export interface TrainLookupResult {
  trainNumber: string;
  trainName: string;
  source: string;
  destination: string;
  sourceCode?: string;
  destinationCode?: string;
  type?: string;
  runningDays?: string[];
  departureTime?: string;
  arrivalTime?: string;
  durationFormatted?: string;
}

export interface PnrPassengerStatus {
  passengerNumber: number;
  bookingStatus: string;
  currentStatus: string;
  coach?: string | null;
  berth?: string | null;
}

export interface PnrStatusResult {
  pnr: string;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  boardingPoint: StationReference;
  destinationStation: StationReference;
  journeyClass: string;
  chartStatus: string;
  passengers: PnrPassengerStatus[];
  lastUpdated: string;
  dataSource: string;
  freshness: DataFreshness;
}

export interface RailwayProvider {
  name: string;
  getTrainStatus(trainNumber: string, date?: string): Promise<TrainStatusResult>;
  getTrainRoute(trainNumber: string): Promise<TrainRouteResult>;
  getTrainSchedule(trainNumber: string): Promise<TrainScheduleResult>;
  lookupTrain(trainNumber: string): Promise<TrainLookupResult>;
  searchTrain(query: string): Promise<TrainSearchResult[]>;
  searchStation(query: string): Promise<StationSearchResult[]>;
  getStationBoard(stationCode: string): Promise<StationBoardResult>;
  getTrainsBetweenStations?(
    from: string,
    to: string,
    date?: string
  ): Promise<TrainsBetweenResult[]>;
  getPnrStatus?(pnr: string): Promise<PnrStatusResult>;
  getHealth(): Promise<{
    status: string;
    uptime?: number;
    latencyMs?: number;
    provider?: string;
    configured?: boolean;
  }>;
}

export interface NormalizedApiError {
  code:
    | "INVALID_REQUEST"
    | "TRAIN_NOT_FOUND"
    | "STATION_NOT_FOUND"
    | "RATE_LIMITED"
    | "CREDENTIALS_REQUIRED"
    | "PROVIDER_UNAVAILABLE"
    | "INTERNAL_ERROR";
  message: string;
  status: number;
  details?: Record<string, unknown>;
}
