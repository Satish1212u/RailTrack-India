import { recordProviderCall } from "./health";

export class ProviderRequestError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    code: string,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = "ProviderRequestError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const inFlightRequests = new Map<string, Promise<unknown>>();

export function dedupeInFlight<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) return existing as Promise<T>;

  const promise = task().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientStatus(status: number): boolean {
  return status === 500 || status === 502 || status === 503 || status === 504;
}

export async function fetchProviderJson<T>(params: {
  providerName: string;
  url: string;
  headers?: Record<string, string>;
  timeoutMs: number;
  maxRetries?: number;
  method?: "GET" | "POST";
  body?: string;
}): Promise<T> {
  const {
    providerName,
    url,
    headers = {},
    timeoutMs,
    maxRetries = 2,
    method = "GET",
    body,
  } = params;

  let lastError: ProviderRequestError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const start = Date.now();

    try {
      const response = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          ...headers,
        },
        body,
        signal: controller.signal,
        redirect: "error",
      });

      const latency = Date.now() - start;
      const bodyText = await response.text();
      let parsed: unknown = null;
      try {
        parsed = bodyText ? JSON.parse(bodyText) : null;
      } catch {
        parsed = null;
      }

      if (!response.ok) {
        const retryAfterRaw = response.headers.get("retry-after");
        const retryAfterSeconds = retryAfterRaw ? Number(retryAfterRaw) : undefined;
        const parsedObj = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, any>;
        const upstreamCode = String(
          parsedObj?.error?.code || parsedObj?.code || parsedObj?.status || response.status
        );

        let message = "Railway upstream feed is temporarily unavailable.";
        let mappedCode = upstreamCode;

        if (response.status === 400) {
          message = "Invalid parameters sent to railway feed.";
          mappedCode = "INVALID_REQUEST";
        } else if (response.status === 401 || response.status === 403) {
          message = "Railway API credentials are invalid or lack permission for this endpoint.";
          mappedCode = "PROVIDER_AUTH_ERROR";
        } else if (response.status === 404 || upstreamCode === "TRAIN_NOT_FOUND") {
          message = "No running record for this service. Check the train number and departure date.";
          mappedCode = "TRAIN_NOT_FOUND";
        } else if (response.status === 429) {
          message = "Railway data provider rate limit reached. Please retry shortly or check NTES.";
          mappedCode = "RATE_LIMITED";
        }

        const err = new ProviderRequestError(
          message,
          response.status,
          mappedCode,
          Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined
        );

        recordProviderCall(providerName, false, latency, mappedCode);

        // Retry ONLY on transient 5xx responses
        if (isTransientStatus(response.status) && attempt < maxRetries) {
          lastError = err;
          await sleep(250 * Math.pow(2, attempt));
          continue;
        }
        throw err;
      }

      if (!parsed || typeof parsed !== "object") {
        const err = new ProviderRequestError(
          "Provider returned non-JSON or empty response.",
          502,
          "INVALID_UPSTREAM_RESPONSE"
        );
        recordProviderCall(providerName, false, latency, err.code);
        throw err;
      }

      recordProviderCall(providerName, true, latency);
      return parsed as T;
    } catch (error: any) {
      const latency = Date.now() - start;
      if (error instanceof ProviderRequestError) {
        throw error;
      }

      const isAbort = error?.name === "AbortError";
      const err = new ProviderRequestError(
        isAbort
          ? "Railway data provider request timed out."
          : "Unable to connect to railway data provider.",
        isAbort ? 504 : 503,
        isAbort ? "PROVIDER_TIMEOUT" : "PROVIDER_UNAVAILABLE"
      );

      recordProviderCall(providerName, false, latency, err.code);
      lastError = err;

      if (attempt < maxRetries) {
        await sleep(250 * Math.pow(2, attempt));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw (
    lastError ||
    new ProviderRequestError("Railway provider unavailable.", 503, "PROVIDER_UNAVAILABLE")
  );
}
