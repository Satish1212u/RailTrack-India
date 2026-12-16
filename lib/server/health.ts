export interface ProviderHealthMetrics {
  provider: string;
  totalCalls: number;
  successCalls: number;
  errorCalls: number;
  lastErrorCode: string | null;
  lastCheckedAt: string | null;
  avgLatencyMs: number;
  status: "OPERATIONAL" | "DEGRADED" | "UNCONFIGURED";
}

const metricsMap = new Map<
  string,
  {
    totalCalls: number;
    successCalls: number;
    errorCalls: number;
    lastErrorCode: string | null;
    lastCheckedAt: string | null;
    totalLatencyMs: number;
  }
>();

export function recordProviderCall(
  provider: string,
  success: boolean,
  latencyMs: number,
  errorCode?: string
): void {
  const current = metricsMap.get(provider) || {
    totalCalls: 0,
    successCalls: 0,
    errorCalls: 0,
    lastErrorCode: null,
    lastCheckedAt: null,
    totalLatencyMs: 0,
  };

  current.totalCalls += 1;
  if (success) {
    current.successCalls += 1;
    current.lastErrorCode = null;
  } else {
    current.errorCalls += 1;
    current.lastErrorCode = errorCode || "ERROR";
  }
  current.totalLatencyMs += Math.max(0, latencyMs);
  current.lastCheckedAt = new Date().toISOString();
  metricsMap.set(provider, current);
}

export function getProviderHealthSnapshot(): ProviderHealthMetrics[] {
  const result: ProviderHealthMetrics[] = [];
  for (const [provider, m] of metricsMap.entries()) {
    const errorRate = m.totalCalls > 0 ? m.errorCalls / m.totalCalls : 0;
    result.push({
      provider,
      totalCalls: m.totalCalls,
      successCalls: m.successCalls,
      errorCalls: m.errorCalls,
      lastErrorCode: m.lastErrorCode,
      lastCheckedAt: m.lastCheckedAt,
      avgLatencyMs: m.totalCalls > 0 ? Math.round(m.totalLatencyMs / m.totalCalls) : 0,
      status: errorRate >= 0.6 && m.lastErrorCode ? "DEGRADED" : "OPERATIONAL",
    });
  }
  return result;
}
