import {
  RailwayProvider,
  TrainStatusResult,
  TrainRouteResult,
  TrainScheduleResult,
  TrainSearchResult,
  StationSearchResult,
  StationBoardResult,
  TrainsBetweenResult,
  TrainLookupResult,
  LiveStationTrainItem,
} from "@/types/railway";
import {
  TRAINS_FIXTURES,
  STATIONS_DATABASE,
} from "@/lib/data/railwayFixtures";
import {
  assessJourneyDateWindow,
  getISTTodayDate,
} from "@/lib/time/ist";
import {
  findTrainsBetweenInCatalog,
  searchStationsCatalog,
  searchTrainsCatalog,
} from "@/lib/search/catalogSearch";
import { VERIFIED_SCHEDULES } from "@/lib/data/verifiedSchedules";

export class MockRailwayProvider implements RailwayProvider {
  name = "Railway Verified Fixture Provider";

  async getTrainStatus(
    trainNumber: string,
    date?: string
  ): Promise<TrainStatusResult> {
    const clean = trainNumber.trim();
    const fixture = TRAINS_FIXTURES[clean];
    if (!fixture) {
      const error = new Error(`Train ${clean} not found in demo fixtures`);
      (error as unknown as { status: number }).status = 404;
      throw error;
    }

    const journeyDate = date || getISTTodayDate();
    const firstDep = fixture.stops[0]?.scheduledDeparture;
    const window = assessJourneyDateWindow({
      originDate: journeyDate,
      departureHHmm: firstDep,
      durationFormatted: fixture.totalDurationFormatted,
      operatingDays: fixture.operatingDays,
    });

    const { mockRunningState, stops, source, destination, totalDistanceKm } = fixture;

    // Never show a future train or long-completed journey as currently running
    if (window === "FUTURE" || window === "DOES_NOT_RUN") {
      const firstStop = stops[0];
      const nextStop = stops[1] || null;
      return {
        trainNumber: fixture.trainNumber,
        trainName: fixture.trainName,
        source,
        destination,
        runningState: "NOT_STARTED",
        delayMinutes: 0,
        delayKnown: true,
        currentStation: null,
        previousStation: null,
        nextStation: nextStop
          ? {
              code: nextStop.station.code,
              name: nextStop.station.name,
              scheduledArrival: nextStop.scheduledArrival,
              expectedArrival: "--:--",
              delayMinutes: null,
              distanceRemainingKm: nextStop.distanceKm,
            }
          : null,
        lastReportedStation: {
          code: firstStop.station.code,
          name: firstStop.station.name,
          reportedAt: firstStop.scheduledDeparture,
          delayMinutes: 0,
          status:
            window === "DOES_NOT_RUN"
              ? "Does not run on selected date"
              : "Scheduled to depart",
        },
        journeyDate,
        startDate: journeyDate,
        completedStopsCount: 0,
        totalStopsCount: stops.length,
        progressPercentage: 0,
        distanceCoveredKm: 0,
        totalDistanceKm,
        lastUpdated: new Date().toISOString(),
        freshness: "FIXTURE",
        dataSource: "Demo • simulated journey",
        isEstimatedLocation: false,
        cancellationNotice: null,
        diversionNotice: null,
        rescheduledNotice: null,
      };
    }

    if (window === "COMPLETED") {
      const lastStop = stops[stops.length - 1];
      const prevStop = stops.length > 1 ? stops[stops.length - 2] : null;
      return {
        trainNumber: fixture.trainNumber,
        trainName: fixture.trainName,
        source,
        destination,
        runningState: "COMPLETED",
        delayMinutes: mockRunningState.delayMinutes,
        delayKnown: true,
        currentStation: {
          code: lastStop.station.code,
          name: lastStop.station.name,
          departureTime: "END",
          delayMinutes: mockRunningState.delayMinutes,
          platform: lastStop.platform,
          isDeparted: false,
        },
        previousStation: prevStop ? prevStop.station : null,
        nextStation: null,
        lastReportedStation: {
          code: lastStop.station.code,
          name: lastStop.station.name,
          reportedAt: lastStop.actualArrival || lastStop.scheduledArrival,
          delayMinutes: mockRunningState.delayMinutes,
          status: "Arrived at destination",
        },
        journeyDate,
        startDate: journeyDate,
        completedStopsCount: stops.length,
        totalStopsCount: stops.length,
        progressPercentage: 100,
        distanceCoveredKm: totalDistanceKm,
        totalDistanceKm,
        lastUpdated: new Date().toISOString(),
        freshness: "FIXTURE",
        dataSource: "Demo • simulated journey",
        isEstimatedLocation: false,
        cancellationNotice: null,
        diversionNotice: null,
        rescheduledNotice: null,
      };
    }

    const currentStopIndex = Math.min(mockRunningState.currentStopIndex, stops.length - 1);
    const currentStop = stops[currentStopIndex];
    const prevStop = currentStopIndex > 0 ? stops[currentStopIndex - 1] : null;
    const nextStop =
      currentStopIndex < stops.length - 1 ? stops[currentStopIndex + 1] : null;

    const completedStopsCount = currentStopIndex + 1;
    const totalStopsCount = stops.length;
    const progressPercentage = Math.round(
      (completedStopsCount / totalStopsCount) * 100
    );
    const distanceCoveredKm = currentStop.distanceKm;

    return {
      trainNumber: fixture.trainNumber,
      trainName: fixture.trainName,
      source,
      destination,
      runningState: mockRunningState.state,
      delayMinutes: mockRunningState.delayMinutes,
      delayKnown: true,
      currentStation: {
        code: currentStop.station.code,
        name: currentStop.station.name,
        departureTime: currentStop.actualDeparture || currentStop.scheduledDeparture,
        delayMinutes: currentStop.delayMinutes,
        platform: currentStop.platform,
        isDeparted: currentStop.status === "COMPLETED",
      },
      previousStation: prevStop ? prevStop.station : null,
      nextStation: nextStop
        ? {
            code: nextStop.station.code,
            name: nextStop.station.name,
            scheduledArrival: nextStop.scheduledArrival,
            expectedArrival: nextStop.expectedArrival || nextStop.scheduledArrival,
            delayMinutes: nextStop.delayMinutes,
            distanceRemainingKm: nextStop.distanceKm - distanceCoveredKm,
          }
        : null,
      lastReportedStation: {
        code: currentStop.station.code,
        name: currentStop.station.name,
        reportedAt: currentStop.actualDeparture || currentStop.scheduledDeparture,
        delayMinutes: currentStop.delayMinutes,
        status: currentStop.status === "COMPLETED" ? "Departed" : "At Platform",
      },
      journeyDate,
      startDate: journeyDate,
      completedStopsCount,
      totalStopsCount,
      progressPercentage,
      distanceCoveredKm,
      totalDistanceKm,
      lastUpdated: new Date().toISOString(),
      freshness: "FIXTURE",
      dataSource: "Demo • simulated journey",
      isEstimatedLocation: false,
      cancellationNotice: null,
      diversionNotice: null,
      rescheduledNotice: null,
    };
  }

  async getTrainRoute(trainNumber: string): Promise<TrainRouteResult> {
    const clean = trainNumber.trim();
    const fixture = TRAINS_FIXTURES[clean];
    if (fixture) {
      return {
        trainNumber: fixture.trainNumber,
        trainName: fixture.trainName,
        source: fixture.source,
        destination: fixture.destination,
        totalDistanceKm: fixture.totalDistanceKm,
        totalDurationFormatted: fixture.totalDurationFormatted,
        operatingDays: fixture.operatingDays,
        classesAvailable: fixture.classes,
        stops: fixture.stops,
        lastUpdated: new Date().toISOString(),
        freshness: "FIXTURE",
      };
    }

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
        stops: verified.stops,
        lastUpdated: "",
        freshness: "TIMETABLE",
      };
    }

    const error = new Error(`Route for train ${clean} not found`);
    (error as unknown as { status: number }).status = 404;
    throw error;
  }

  async getTrainSchedule(trainNumber: string): Promise<TrainScheduleResult> {
    const route = await this.getTrainRoute(trainNumber);
    const firstStop = route.stops[0];
    const lastStop = route.stops[route.stops.length - 1];

    return {
      trainNumber: route.trainNumber,
      trainName: route.trainName,
      source: route.source,
      destination: route.destination,
      departureTime: firstStop.scheduledDeparture,
      arrivalTime: lastStop.scheduledArrival,
      durationFormatted: route.totalDurationFormatted,
      runningDays: route.operatingDays,
      classes: route.classesAvailable,
      stopsCount: route.stops.length,
    };
  }

  async lookupTrain(trainNumber: string): Promise<TrainLookupResult> {
    const cleanNumber = trainNumber.trim();
    const fixture = TRAINS_FIXTURES[cleanNumber] || VERIFIED_SCHEDULES[cleanNumber];
    if (!fixture) {
      const error = new Error("Train not found. Please check the train number.");
      (error as unknown as { status: number }).status = 404;
      throw error;
    }

    return {
      trainNumber: fixture.trainNumber,
      trainName: fixture.trainName,
      source: fixture.source.name,
      destination: fixture.destination.name,
      sourceCode: fixture.source.code,
      destinationCode: fixture.destination.code,
      type: fixture.type,
      runningDays: fixture.operatingDays,
    };
  }

  async searchTrain(query: string): Promise<TrainSearchResult[]> {
    return searchTrainsCatalog(query, 20);
  }

  async searchStation(query: string): Promise<StationSearchResult[]> {
    return searchStationsCatalog(query, 20);
  }

  async getStationBoard(stationCode: string): Promise<StationBoardResult> {
    const cleanCode = stationCode.trim().toUpperCase();
    const station = STATIONS_DATABASE[cleanCode];

    if (!station) {
      const error = new Error(`Station code ${cleanCode} not found`);
      (error as unknown as { status: number }).status = 404;
      throw error;
    }

    const liveTrains: LiveStationTrainItem[] = [];

    for (const fixture of Object.values(TRAINS_FIXTURES)) {
      const stop = fixture.stops.find((s) => s.station.code === cleanCode);
      if (stop) {
        const isOrigin = stop.scheduledArrival === "START";
        const isDestination = stop.scheduledDeparture === "END";
        const delay = stop.delayMinutes ?? 0;

        if (!isOrigin) {
          liveTrains.push({
            trainNumber: fixture.trainNumber,
            trainName: fixture.trainName,
            origin: fixture.source,
            destination: fixture.destination,
            scheduledTime: stop.scheduledArrival,
            expectedTime: stop.expectedArrival || stop.scheduledArrival,
            delayMinutes: stop.delayMinutes,
            platform: stop.platform || "1",
            type: "ARRIVAL",
            status: delay > 15 ? "DELAYED" : "ON_TIME",
          });
        }

        if (!isDestination) {
          liveTrains.push({
            trainNumber: fixture.trainNumber,
            trainName: fixture.trainName,
            origin: fixture.source,
            destination: fixture.destination,
            scheduledTime: stop.scheduledDeparture,
            expectedTime: stop.expectedDeparture || stop.scheduledDeparture,
            delayMinutes: stop.delayMinutes,
            platform: stop.platform || "1",
            type: "DEPARTURE",
            status: delay > 15 ? "DELAYED" : "ON_TIME",
          });
        }
      }
    }

    return {
      station,
      timeWindowHours: 4,
      trains: liveTrains,
      lastUpdated: new Date().toISOString(),
      freshness: "FIXTURE",
      dataSource: "Demo • simulated station board",
    };
  }

  async getTrainsBetweenStations(
    from: string,
    to: string,
    _date?: string
  ): Promise<TrainsBetweenResult[]> {
    return findTrainsBetweenInCatalog(from, to);
  }

  async getHealth() {
    return {
      status: "OPERATIONAL",
      provider: this.name,
      configured: true,
      uptime: 100,
      latencyMs: 1,
    };
  }
}
