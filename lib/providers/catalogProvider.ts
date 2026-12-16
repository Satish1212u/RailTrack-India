import {
  RailwayProvider,
  StationBoardResult,
  StationSearchResult,
  TrainLookupResult,
  TrainRouteResult,
  TrainScheduleResult,
  TrainSearchResult,
  TrainStatusResult,
  TrainsBetweenResult,
} from "@/types/railway";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";
import { getStationFromCatalog, getTrainFromCatalog } from "@/lib/data/catalog";
import {
  findTrainsBetweenInCatalog,
  searchStationsCatalog,
  searchTrainsCatalog,
} from "@/lib/search/catalogSearch";
import { ProviderRequestError } from "@/lib/server/httpClient";

export function buildCredentialsMissingError(): ProviderRequestError {
  return new ProviderRequestError(
    "Live running status requires server-side railway API credentials (RAILRADAR_API_KEY or RAILWAY_API_KEY). Configure .env.local or check NTES for live status; scheduled timetable data is shown below when available.",
    503,
    "CREDENTIALS_REQUIRED"
  );
}

export class CatalogRailwayProvider implements RailwayProvider {
  name = "Indian Railways Catalog (Schedule Only)";

  async getTrainStatus(_trainNumber: string, _date?: string): Promise<TrainStatusResult> {
    throw buildCredentialsMissingError();
  }

  async getStationBoard(_stationCode: string): Promise<StationBoardResult> {
    throw buildCredentialsMissingError();
  }

  async getTrainRoute(trainNumber: string): Promise<TrainRouteResult> {
    const clean = trainNumber.trim();
    const verified = VERIFIED_SCHEDULES[clean];
    if (verified) {
      return {
        trainNumber: verified.trainNumber,
        trainName: verified.trainName,
        source: verified.source,
        destination: verified.destination,
        totalDistanceKm: verified.totalDistanceKm,
        totalDurationFormatted: verified.totalDurationFormatted,
        operatingDays: verified.operatingDays,
        classesAvailable: verified.classes,
        stops: verified.stops.map((s) => ({ ...s })),
        lastUpdated: "",
        freshness: "TIMETABLE",
        dataSource: "Verified Timetable Catalog",
      };
    }

    const catalogEntry = getTrainFromCatalog(clean);
    if (!catalogEntry) {
      throw new ProviderRequestError(
        `No timetable record found for train ${clean}.`,
        404,
        "TRAIN_NOT_FOUND"
      );
    }

    return {
      trainNumber: catalogEntry.trainNumber,
      trainName: catalogEntry.trainName,
      source: catalogEntry.source,
      destination: catalogEntry.destination,
      totalDistanceKm: catalogEntry.distanceKm,
      totalDurationFormatted: catalogEntry.durationFormatted,
      operatingDays: ["Check schedule"],
      classesAvailable: catalogEntry.classes,
      stops: [
        {
          stopNumber: 1,
          station: catalogEntry.source,
          scheduledArrival: "START",
          actualArrival: null,
          expectedArrival: null,
          scheduledDeparture: catalogEntry.departureTime,
          actualDeparture: null,
          expectedDeparture: null,
          delayMinutes: null,
          platform: null,
          distanceKm: 0,
          dayCount: 1,
          status: "UPCOMING",
          isHalt: true,
        },
        {
          stopNumber: 2,
          station: catalogEntry.destination,
          scheduledArrival: catalogEntry.arrivalTime,
          actualArrival: null,
          expectedArrival: null,
          scheduledDeparture: "END",
          actualDeparture: null,
          expectedDeparture: null,
          delayMinutes: null,
          platform: null,
          distanceKm: catalogEntry.distanceKm,
          dayCount: 1,
          status: "UPCOMING",
          isHalt: true,
        },
      ],
      lastUpdated: "",
      freshness: "TIMETABLE",
      dataSource: "Indian Railways CC0 Catalog (Endpoints Only)",
    };
  }

  async getTrainSchedule(trainNumber: string): Promise<TrainScheduleResult> {
    const route = await this.getTrainRoute(trainNumber);
    const first = route.stops[0];
    const last = route.stops[route.stops.length - 1];
    return {
      trainNumber: route.trainNumber,
      trainName: route.trainName,
      source: route.source,
      destination: route.destination,
      departureTime: first?.scheduledDeparture || "--:--",
      arrivalTime: last?.scheduledArrival || "--:--",
      durationFormatted: route.totalDurationFormatted,
      runningDays: route.operatingDays,
      classes: route.classesAvailable,
      stopsCount: route.stops.length,
    };
  }

  async lookupTrain(trainNumber: string): Promise<TrainLookupResult> {
    const clean = trainNumber.trim();
    const verified = VERIFIED_SCHEDULES[clean];
    if (verified) {
      return {
        trainNumber: verified.trainNumber,
        trainName: verified.trainName,
        source: verified.source.name,
        destination: verified.destination.name,
        sourceCode: verified.source.code,
        destinationCode: verified.destination.code,
        type: verified.type,
        runningDays: verified.operatingDays,
        departureTime: verified.stops[0]?.scheduledDeparture,
        arrivalTime: verified.stops.at(-1)?.scheduledArrival,
        durationFormatted: verified.totalDurationFormatted,
      };
    }

    const catalogEntry = getTrainFromCatalog(clean);
    if (!catalogEntry) {
      throw new ProviderRequestError(
        "Train not found in railway catalog. Please check the 5-digit train number.",
        404,
        "TRAIN_NOT_FOUND"
      );
    }

    return {
      trainNumber: catalogEntry.trainNumber,
      trainName: catalogEntry.trainName,
      source: catalogEntry.source.name,
      destination: catalogEntry.destination.name,
      sourceCode: catalogEntry.source.code,
      destinationCode: catalogEntry.destination.code,
      type: catalogEntry.type,
      departureTime: catalogEntry.departureTime,
      arrivalTime: catalogEntry.arrivalTime,
      durationFormatted: catalogEntry.durationFormatted,
    };
  }

  async searchTrain(query: string): Promise<TrainSearchResult[]> {
    return searchTrainsCatalog(query, 20);
  }

  async searchStation(query: string): Promise<StationSearchResult[]> {
    return searchStationsCatalog(query, 20);
  }

  async getTrainsBetweenStations(
    from: string,
    to: string,
    _date?: string
  ): Promise<TrainsBetweenResult[]> {
    const cleanFrom = from.trim().toUpperCase();
    const cleanTo = to.trim().toUpperCase();
    if (!getStationFromCatalog(cleanFrom) && !getStationFromCatalog(cleanTo)) {
      throw new ProviderRequestError(
        `Station code not found in catalog.`,
        404,
        "STATION_NOT_FOUND"
      );
    }
    return findTrainsBetweenInCatalog(cleanFrom, cleanTo);
  }

  async getHealth() {
    return {
      status: "UNCONFIGURED",
      provider: this.name,
      configured: false,
      latencyMs: 0,
    };
  }
}
