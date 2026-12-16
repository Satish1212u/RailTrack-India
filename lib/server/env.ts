export type ConfiguredProviderMode = "auto" | "railradar" | "railengine" | "mock";

export interface ServerRailwayEnv {
  providerMode: ConfiguredProviderMode;
  railRadarApiKey: string;
  railRadarBaseUrl: string;
  railEngineApiKey: string;
  railEngineBaseUrl: string;
  timeoutMs: number;
}

export function getServerRailwayEnv(): ServerRailwayEnv {
  const rawMode = (process.env.RAILWAY_PROVIDER || "auto").trim().toLowerCase();
  const providerMode: ConfiguredProviderMode =
    rawMode === "railradar" || rawMode === "railengine" || rawMode === "mock"
      ? rawMode
      : "auto";

  const railRadarApiKey = (process.env.RAILRADAR_API_KEY || "").trim();
  const railRadarBaseUrl = (
    process.env.RAILRADAR_API_BASE_URL || "https://api.railradar.in"
  )
    .trim()
    .replace(/\/$/, "");

  const railEngineApiKey = (process.env.RAILWAY_API_KEY || "").trim();
  let railEngineBaseUrl = (
    process.env.RAILWAY_API_BASE_URL || "https://railway-engine.apkscope.workers.dev"
  ).trim();
  if (railEngineBaseUrl.includes("railengine.vercel.app")) {
    railEngineBaseUrl = "https://railway-engine.apkscope.workers.dev";
  }
  railEngineBaseUrl = railEngineBaseUrl.replace(/\/$/, "");

  const parsedTimeout = Number(process.env.RAILWAY_API_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 1000 && parsedTimeout <= 30000
      ? parsedTimeout
      : 8000;

  return {
    providerMode,
    railRadarApiKey,
    railRadarBaseUrl,
    railEngineApiKey,
    railEngineBaseUrl,
    timeoutMs,
  };
}

export function getPublicProviderCapabilities() {
  const env = getServerRailwayEnv();
  const isMock = env.providerMode === "mock";
  const hasRailRadar = Boolean(env.railRadarApiKey);
  const hasRailEngine = Boolean(env.railEngineApiKey);
  const hasLiveCredentials =
    (env.providerMode === "railradar" && hasRailRadar) ||
    (env.providerMode === "railengine" && hasRailEngine) ||
    (env.providerMode === "auto" && (hasRailRadar || hasRailEngine));

  return {
    mode: env.providerMode,
    isMock,
    hasLiveCredentials,
    activeLiveProvider: isMock
      ? "mock"
      : env.providerMode === "railradar"
      ? hasRailRadar
        ? "railradar"
        : null
      : env.providerMode === "railengine"
      ? hasRailEngine
        ? "railengine"
        : null
      : hasRailRadar
      ? "railradar"
      : hasRailEngine
      ? "railengine"
      : null,
  };
}
