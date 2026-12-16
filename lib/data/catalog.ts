import stationsRaw from "./stationsCatalog.json";
import trainsRaw from "./trainsCatalog.json";
import { StationReference, TrainSearchResult } from "@/types/railway";

type RawStationTuple = [string, string, string, string, number | null, number | null];
type RawTrainTuple = [
  string, // 0: trainNumber
  string, // 1: trainName
  string, // 2: fromCode
  string, // 3: fromName
  string, // 4: toCode
  string, // 5: toName
  string, // 6: depHHmm
  string, // 7: arrHHmm
  string, // 8: durationFormatted
  number, // 9: distanceKm
  string, // 10: type
  string[], // 11: classes
];

export interface CatalogTrainEntry {
  trainNumber: string;
  trainName: string;
  source: StationReference;
  destination: StationReference;
  departureTime: string;
  arrivalTime: string;
  durationFormatted: string;
  distanceKm: number;
  type: string;
  classes: string[];
}

let stationsByCode: Map<string, StationReference> | null = null;
let allStationsList: StationReference[] | null = null;
let trainsByNumber: Map<string, CatalogTrainEntry> | null = null;
let allTrainsList: CatalogTrainEntry[] | null = null;

function ensureStationsLoaded(): Map<string, StationReference> {
  if (stationsByCode) return stationsByCode;
  const map = new Map<string, StationReference>();
  const list: StationReference[] = [];
  for (const row of stationsRaw as RawStationTuple[]) {
    const [code, name, state, zone, lat, lon] = row;
    const station: StationReference = {
      code,
      name,
      state: state || undefined,
      zone: zone || undefined,
      coordinates:
        typeof lat === "number" && typeof lon === "number"
          ? { latitude: lat, longitude: lon }
          : undefined,
    };
    map.set(code, station);
    list.push(station);
  }
  stationsByCode = map;
  allStationsList = list;
  return map;
}

function ensureTrainsLoaded(): Map<string, CatalogTrainEntry> {
  if (trainsByNumber) return trainsByNumber;
  const stationMap = ensureStationsLoaded();
  const map = new Map<string, CatalogTrainEntry>();
  const list: CatalogTrainEntry[] = [];

  for (const row of trainsRaw as RawTrainTuple[]) {
    const [
      trainNumber,
      trainName,
      fromCode,
      fromName,
      toCode,
      toName,
      departureTime,
      arrivalTime,
      durationFormatted,
      distanceKm,
      type,
      classes,
    ] = row;

    const source = stationMap.get(fromCode) || {
      code: fromCode,
      name: fromName || fromCode,
    };
    const destination = stationMap.get(toCode) || {
      code: toCode,
      name: toName || toCode,
    };

    const entry: CatalogTrainEntry = {
      trainNumber,
      trainName,
      source,
      destination,
      departureTime,
      arrivalTime,
      durationFormatted,
      distanceKm,
      type,
      classes,
    };
    map.set(trainNumber, entry);
    list.push(entry);
  }

  trainsByNumber = map;
  allTrainsList = list;
  return map;
}

export function getStationFromCatalog(code: string): StationReference | undefined {
  return ensureStationsLoaded().get(code.trim().toUpperCase());
}

export function getAllCatalogStations(): StationReference[] {
  ensureStationsLoaded();
  return allStationsList || [];
}

export function getTrainFromCatalog(trainNumber: string): CatalogTrainEntry | undefined {
  return ensureTrainsLoaded().get(trainNumber.trim());
}

export function getAllCatalogTrains(): CatalogTrainEntry[] {
  ensureTrainsLoaded();
  return allTrainsList || [];
}

export function toTrainSearchResult(entry: CatalogTrainEntry, runningDays?: string[]): TrainSearchResult {
  return {
    trainNumber: entry.trainNumber,
    trainName: entry.trainName,
    source: entry.source,
    destination: entry.destination,
    type: entry.type,
    runningDays,
    departureTime: entry.departureTime,
    arrivalTime: entry.arrivalTime,
    durationFormatted: entry.durationFormatted,
  };
}
