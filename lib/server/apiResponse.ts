import { NextResponse } from "next/server";
import { NormalizedApiError } from "@/types/railway";

export function normalizeApiError(error: any, fallbackMessage: string): {
  status: number;
  body: { success: false; error: NormalizedApiError };
} {
  const rawStatus = Number(error?.status);
  const status =
    Number.isFinite(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : error?.message?.toLowerCase().includes("not found")
      ? 404
      : 500;

  let code: NormalizedApiError["code"] = "INTERNAL_ERROR";
  if (error?.code === "CREDENTIALS_REQUIRED") {
    code = "CREDENTIALS_REQUIRED";
  } else if (status === 400) {
    code = "INVALID_REQUEST";
  } else if (status === 404) {
    code = error?.code === "STATION_NOT_FOUND" ? "STATION_NOT_FOUND" : "TRAIN_NOT_FOUND";
  } else if (status === 429) {
    code = "RATE_LIMITED";
  } else if (status === 401 || status === 403 || status === 502 || status === 503 || status === 504) {
    code = "PROVIDER_UNAVAILABLE";
  }

  return {
    status,
    body: {
      success: false,
      error: {
        code,
        message: error?.message || fallbackMessage,
        status,
      },
    },
  };
}

export function jsonErrorResponse(error: any, fallbackMessage: string) {
  const { status, body } = normalizeApiError(error, fallbackMessage);
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
