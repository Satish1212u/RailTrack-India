"use client";

import { useState, useEffect, useRef } from "react";
import { TrainLookupResult } from "@/types/railway";

// Client-side memory cache across component re-renders
const lookupCache = new Map<string, TrainLookupResult>();

export interface UseTrainLookupReturn {
  lookupData: TrainLookupResult | null;
  isLoading: boolean;
  error: string | null;
  clearLookup: () => void;
}

export function useTrainLookup(inputQuery: string): UseTrainLookupReturn {
  const [lookupData, setLookupData] = useState<TrainLookupResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active abort controller reference for canceling pending requests
  const abortControllerRef = useRef<AbortController | null>(null);

  // Keep track of the latest trimmed train number to prevent stale responses
  const activeNumberRef = useRef<string>("");

  useEffect(() => {
    // Abort any ongoing request immediately when input changes
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const trimmed = inputQuery.trim();
    const isFiveDigits = /^\d{5}$/.test(trimmed);

    // If input is not a 5-digit train number, clear previous results immediately
    if (!isFiveDigits) {
      setLookupData(null);
      setError(null);
      setIsLoading(false);
      activeNumberRef.current = "";
      return;
    }

    activeNumberRef.current = trimmed;

    // Check client-side cache first for instant resolution without network roundtrip
    if (lookupCache.has(trimmed)) {
      setLookupData(lookupCache.get(trimmed)!);
      setError(null);
      setIsLoading(false);
      return;
    }

    // Reset previous data while waiting for new lookup
    setLookupData(null);
    setError(null);
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // 450ms debounce before triggering network request
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/trains/lookup?number=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const json = await res.json();

        // Guard against race conditions if query changed while request was in-flight
        if (activeNumberRef.current !== trimmed) {
          return;
        }

        if (json.success && json.data) {
          lookupCache.set(trimmed, json.data);
          setLookupData(json.data);
          setError(null);
        } else {
          setError(
            json.error?.message || "Train not found. Please check the train number."
          );
          setLookupData(null);
        }
      } catch (err: any) {
        if (err.name === "AbortError") {
          // Expected when aborted; do nothing
          return;
        }
        if (activeNumberRef.current === trimmed) {
          setError("Failed to fetch train details. Please check your network.");
          setLookupData(null);
        }
      } finally {
        if (activeNumberRef.current === trimmed) {
          setIsLoading(false);
        }
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputQuery]);

  const clearLookup = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLookupData(null);
    setError(null);
    setIsLoading(false);
    activeNumberRef.current = "";
  };

  return {
    lookupData,
    isLoading,
    error,
    clearLookup,
  };
}
