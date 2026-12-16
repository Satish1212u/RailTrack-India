import { RailwayProvider } from "@/types/railway";
import { getPublicProviderCapabilities, getServerRailwayEnv } from "@/lib/server/env";
import { MockRailwayProvider } from "./mockRailway";
import { RailEngineProvider } from "./railEngine";
import { RailRadarProvider } from "./railRadar";
import { CatalogRailwayProvider } from "./catalogProvider";

let providerInstance: RailwayProvider | null = null;

class CompositeRailwayProvider implements RailwayProvider {
  name: string;
  private primary: RailwayProvider;
  private secondary: RailwayProvider | null;
  private catalog: CatalogRailwayProvider;

  constructor(
    primary: RailwayProvider,
    secondary: RailwayProvider | null
  ) {
    this.primary = primary;
    this.secondary = secondary;
    this.catalog = new CatalogRailwayProvider();
    this.name = primary.name;
  }

  async getTrainStatus(trainNumber: string, date?: string) {
    try {
      return await this.primary.getTrainStatus(trainNumber, date);
    } catch (err: any) {
      if (this.secondary && err?.status !== 400 && err?.status !== 404) {
        return this.secondary.getTrainStatus(trainNumber, date);
      }
      throw err;
    }
  }

  async getTrainRoute(trainNumber: string) {
    try {
      return await this.primary.getTrainRoute(trainNumber);
    } catch (err: any) {
      if (this.secondary && err?.status !== 400) {
        try {
          return await this.secondary.getTrainRoute(trainNumber);
        } catch {
          // Fall through to verified static timetable catalog (labeled TIMETABLE, never LIVE)
        }
      }
      if (err?.status !== 400) {
        return this.catalog.getTrainRoute(trainNumber);
      }
      throw err;
    }
  }

  async getTrainSchedule(trainNumber: string) {
    try {
      return await this.primary.getTrainSchedule(trainNumber);
    } catch {
      return this.catalog.getTrainSchedule(trainNumber);
    }
  }

  async lookupTrain(trainNumber: string) {
    try {
      return await this.primary.lookupTrain(trainNumber);
    } catch (err: any) {
      if (err?.status !== 400) {
        return this.catalog.lookupTrain(trainNumber);
      }
      throw err;
    }
  }

  async searchTrain(query: string) {
    return this.primary.searchTrain(query);
  }

  async searchStation(query: string) {
    return this.primary.searchStation(query);
  }

  async getStationBoard(stationCode: string) {
    try {
      return await this.primary.getStationBoard(stationCode);
    } catch (err: any) {
      if (this.secondary && err?.status !== 400) {
        return this.secondary.getStationBoard(stationCode);
      }
      throw err;
    }
  }

  async getTrainsBetweenStations(from: string, to: string, date?: string) {
    if (this.primary.getTrainsBetweenStations) {
      try {
        return await this.primary.getTrainsBetweenStations(from, to, date);
      } catch (err: any) {
        if (this.secondary?.getTrainsBetweenStations && err?.status !== 400) {
          try {
            return await this.secondary.getTrainsBetweenStations(from, to, date);
          } catch {
            // Fall through to static catalog timetable
          }
        }
        return this.catalog.getTrainsBetweenStations(from, to, date);
      }
    }
    return this.catalog.getTrainsBetweenStations(from, to, date);
  }

  async getPnrStatus(pnr: string) {
    if (this.primary.getPnrStatus) {
      try {
        return await this.primary.getPnrStatus(pnr);
      } catch (err: any) {
        if (this.secondary?.getPnrStatus && err?.status !== 400 && err?.status !== 404) {
          return this.secondary.getPnrStatus(pnr);
        }
        throw err;
      }
    }
    throw Object.assign(
      new Error("PNR status lookup is not supported by the active provider."),
      { status: 503 }
    );
  }

  async getHealth() {
    return this.primary.getHealth();
  }
}

export function getRailwayProvider(): RailwayProvider {
  if (providerInstance) {
    return providerInstance;
  }

  const env = getServerRailwayEnv();

  if (env.providerMode === "mock") {
    providerInstance = new MockRailwayProvider();
    return providerInstance;
  }

  if (env.providerMode === "railradar") {
    providerInstance = new CompositeRailwayProvider(
      new RailRadarProvider({
        baseUrl: env.railRadarBaseUrl,
        apiKey: env.railRadarApiKey,
        timeoutMs: env.timeoutMs,
      }),
      env.railEngineApiKey
        ? new RailEngineProvider({
            baseUrl: env.railEngineBaseUrl,
            apiKey: env.railEngineApiKey,
            timeoutMs: env.timeoutMs,
          })
        : null
    );
    return providerInstance;
  }

  if (env.providerMode === "railengine") {
    providerInstance = new CompositeRailwayProvider(
      new RailEngineProvider({
        baseUrl: env.railEngineBaseUrl,
        apiKey: env.railEngineApiKey,
        timeoutMs: env.timeoutMs,
      }),
      env.railRadarApiKey
        ? new RailRadarProvider({
            baseUrl: env.railRadarBaseUrl,
            apiKey: env.railRadarApiKey,
            timeoutMs: env.timeoutMs,
          })
        : null
    );
    return providerInstance;
  }

  // auto mode
  if (env.railRadarApiKey) {
    providerInstance = new CompositeRailwayProvider(
      new RailRadarProvider({
        baseUrl: env.railRadarBaseUrl,
        apiKey: env.railRadarApiKey,
        timeoutMs: env.timeoutMs,
      }),
      env.railEngineApiKey
        ? new RailEngineProvider({
            baseUrl: env.railEngineBaseUrl,
            apiKey: env.railEngineApiKey,
            timeoutMs: env.timeoutMs,
          })
        : null
    );
    return providerInstance;
  }

  if (env.railEngineApiKey) {
    providerInstance = new CompositeRailwayProvider(
      new RailEngineProvider({
        baseUrl: env.railEngineBaseUrl,
        apiKey: env.railEngineApiKey,
        timeoutMs: env.timeoutMs,
      }),
      null
    );
    return providerInstance;
  }

  providerInstance = new CatalogRailwayProvider();
  return providerInstance;
}

export function resetRailwayProvider(): void {
  providerInstance = null;
}

export function isDemo(): boolean {
  return getPublicProviderCapabilities().isMock;
}

export function isLiveConfigured(): boolean {
  return getPublicProviderCapabilities().hasLiveCredentials;
}
