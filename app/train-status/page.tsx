"use client";

import React, { useState, useEffect, Suspense, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { TrainStatusResult, TrainRouteResult } from "@/types/railway";
import { LiveStatusCard } from "@/components/features/LiveStatusCard";
import { JourneyProgressCard } from "@/components/features/JourneyProgressCard";
import { JourneyTimeline } from "@/components/features/JourneyTimeline";
import { RailwayRouteMap } from "@/components/features/RailwayRouteMap";
import { TrainSearchPanel } from "@/components/features/TrainSearchPanel";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassTabs } from "@/components/ui/GlassTabs";
import {
  Map,
  ListOrdered,
  Calendar,
  MapPin,
  AlertTriangle,
  ExternalLink,
  Train,
  ArrowRight,
  Bookmark,
} from "lucide-react";
import { useFavourites } from "@/lib/hooks/useFavourites";
import {
  computeOriginDateFromBoarding,
  getISTDateOffset,
  getISTTodayDate,
} from "@/lib/time/ist";

function TrainStatusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const trainParam = searchParams.get("train") || "";
  const dateParam = searchParams.get("date") || getISTTodayDate();
  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";

  const [status, setStatus] = useState<TrainStatusResult | null>(null);
  const [routeData, setRouteData] = useState<TrainRouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(trainParam));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusErrorCode, setStatusErrorCode] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"timeline" | "map">("timeline");

  const [boardingCode, setBoardingCode] = useState(fromParam);
  const [destinationCode, setDestinationCode] = useState(toParam);
  const [dateMode, setDateMode] = useState<"origin" | "boarding">("origin");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const { isFavourite, toggleFavourite } = useFavourites();

  const latestRef = useRef(0);

  // Compute effective origin date if user chose "Boarding Date" at an intermediate Day-2+ station
  const selectedBoardingStop = (
    status?.liveStops && status.liveStops.length > 0
      ? status.liveStops
      : routeData?.stops || []
  ).find((s) => s.station.code === boardingCode);
  const effectiveOriginDate =
    dateMode === "boarding" && selectedBoardingStop
      ? computeOriginDateFromBoarding(dateParam, selectedBoardingStop.dayCount)
      : dateParam;

  const updateUrlParams = (updates: {
    date?: string;
    from?: string;
    to?: string;
  }) => {
    const baseSearch =
      typeof window !== "undefined"
        ? window.location.search
        : searchParams.toString();
    const params = new URLSearchParams(baseSearch);
    if (updates.date !== undefined) params.set("date", updates.date);
    if (updates.from !== undefined) {
      if (updates.from) params.set("from", updates.from);
      else params.delete("from");
    } else if (boardingCode && !params.has("from")) {
      params.set("from", boardingCode);
    }
    if (updates.to !== undefined) {
      if (updates.to) params.set("to", updates.to);
      else params.delete("to");
    } else if (destinationCode && !params.has("to")) {
      params.set("to", destinationCode);
    }
    const nextUrl = `/train-status?${params.toString()}`;
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextUrl);
    }
    router.replace(nextUrl, { scroll: false });
  };

  const fetchTrainData = useCallback(
    async (silent = false) => {
      if (!trainParam) {
        ++latestRef.current;
        setStatus(null);
        setRouteData(null);
        setStatusError(null);
        setStatusErrorCode(null);
        setIsLoading(false);
        return;
      }

      const reqId = ++latestRef.current;
      if (silent) setIsRefreshing(true);
      else setIsLoading(true);

      setStatusError(null);
      setStatusErrorCode(null);

      const statusUrl = `/api/trains/status?train=${encodeURIComponent(
        trainParam
      )}&date=${encodeURIComponent(effectiveOriginDate)}`;
      const routeUrl = `/api/trains/route?train=${encodeURIComponent(trainParam)}`;

      try {
        const sResRaw = await fetch(statusUrl, { cache: "no-store" });
        const sJson = await sResRaw.json();
        if (reqId !== latestRef.current) return;

        if (sJson?.success && sJson.data) {
          const statusObj = {
            ...sJson.data,
            boardingDate: dateMode === "boarding" ? dateParam : undefined,
          } as TrainStatusResult;
          setStatus(statusObj);
          setStatusError(null);
          setStatusErrorCode(null);
          setIsLoading(false);
          if (statusObj.liveStops && statusObj.liveStops.length > 0) {
            setBoardingCode((prev) => prev || statusObj.source.code);
            setDestinationCode((prev) => prev || statusObj.destination.code);
          }
        } else {
          setStatus(null);
          setStatusError(sJson?.error?.message || "Live running status unavailable");
          setStatusErrorCode(sJson?.error?.code || null);
        }
      } catch {
        if (reqId !== latestRef.current) return;
        setStatus(null);
        setStatusError("Unable to connect to the railway server. Please check your network.");
        setStatusErrorCode("NETWORK_ERROR");
      }

      // Fetch route (hits warm cache in <1ms when RailRadar /live populated it, or fetches fallback timetable)
      try {
        const rResRaw = await fetch(routeUrl);
        const rJson = await rResRaw.json();
        if (reqId !== latestRef.current) return;
        if (rJson?.success && rJson.data) {
          const rd = rJson.data as TrainRouteResult;
          setRouteData(rd);
          setBoardingCode((prev) => prev || rd.source.code);
          setDestinationCode((prev) => prev || rd.destination.code);
        }
      } catch {
        // Route failure never hides a valid running status
      }

      if (reqId !== latestRef.current) return;
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [trainParam, effectiveOriginDate, dateMode, dateParam]
  );

  useEffect(() => {
    fetchTrainData(false);
  }, [fetchTrainData]);

  // Automatic refresh every 45s while tab is visible & live status is active
  useEffect(() => {
    if (!trainParam || !autoRefresh || statusErrorCode === "CREDENTIALS_REQUIRED") {
      return;
    }

    let timer: ReturnType<typeof setInterval> | null = null;
    const startTimer = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (document.visibilityState === "visible") {
          fetchTrainData(true);
        }
      }, 45_000);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchTrainData(true);
        startTimer();
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    if (document.visibilityState === "visible") {
      startTimer();
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [trainParam, autoRefresh, statusErrorCode, fetchTrainData]);

  const todayIST = getISTTodayDate();
  const yesterdayIST = getISTDateOffset(-1);
  const tomorrowIST = getISTDateOffset(1);

  const stops = React.useMemo(() => {
    const baseStops = routeData?.stops || [];
    const liveStops = status?.liveStops || [];
    if (liveStops.length === 0) return baseStops;
    if (baseStops.length === 0) return liveStops;
    const coordMap = new globalThis.Map(
      baseStops.map((s) => [s.station.code, s.station.coordinates])
    );
    return liveStops.map((ls) => ({
      ...ls,
      station: {
        ...ls.station,
        coordinates: ls.station.coordinates || coordMap.get(ls.station.code),
      },
    }));
  }, [routeData, status]);

  const selectedDestStop = stops.find((s) => s.station.code === destinationCode);
  const segmentDistanceKm =
    selectedBoardingStop &&
    selectedDestStop &&
    selectedDestStop.distanceKm > selectedBoardingStop.distanceKm
      ? selectedDestStop.distanceKm - selectedBoardingStop.distanceKm
      : null;

  return (
    <div className="w-full space-y-6 py-2">
      {/* Search Bar / Change Train & Journey Date Controls */}
      {!trainParam ? (
        <div className="max-w-3xl mx-auto">
          <TrainSearchPanel />
        </div>
      ) : (
        <GlassCard className="p-4 border border-[var(--border-glass)] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Quick Date Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1 mr-1">
                <Calendar className="w-3.5 h-3.5 text-coral" />
                {dateMode === "boarding" ? "Boarding Date:" : "Origin Date:"}
              </span>
              {[
                { label: "Yesterday", val: yesterdayIST },
                { label: "Today", val: todayIST },
                { label: "Tomorrow", val: tomorrowIST },
              ].map((d) => (
                <button
                  key={d.val}
                  type="button"
                  onClick={() => updateUrlParams({ date: d.val })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    dateParam === d.val
                      ? "bg-coral text-white border-coral"
                      : "glass-panel text-[var(--text-secondary)] hover:text-coral"
                  }`}
                >
                  {d.label}
                </button>
              ))}
              <input
                type="date"
                aria-label="Custom journey date"
                value={dateParam}
                onChange={(e) => {
                  if (e.target.value) updateUrlParams({ date: e.target.value });
                }}
                className="rounded-xl px-3 py-1.5 text-xs glass-panel text-[var(--text-primary)] cursor-pointer"
              />
              {stops.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setDateMode((m) => (m === "origin" ? "boarding" : "origin"))
                  }
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold glass-panel text-[var(--text-secondary)] hover:text-coral cursor-pointer"
                  title="Switch between train origin date and your boarding station date"
                >
                  Mode: {dateMode === "origin" ? "Origin Date" : "Boarding Date"}
                </button>
              )}
            </div>

            {/* Boarding & Destination Station Selectors */}
            {stops.length >= 2 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <MapPin className="w-3.5 h-3.5 text-coral shrink-0" />
                <label className="sr-only" htmlFor="boarding-select">
                  Boarding Station
                </label>
                <select
                  id="boarding-select"
                  aria-label="Boarding Station"
                  value={boardingCode}
                  onChange={(e) => {
                    setBoardingCode(e.target.value);
                    updateUrlParams({ from: e.target.value });
                  }}
                  className="rounded-xl px-3 py-1.5 text-xs glass-panel text-[var(--text-primary)] max-w-[180px]"
                >
                  {stops.slice(0, -1).map((s) => (
                    <option key={s.station.code} value={s.station.code}>
                      From: {s.station.code} — {s.station.name}
                    </option>
                  ))}
                </select>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <label className="sr-only" htmlFor="dest-select">
                  Destination Station
                </label>
                <select
                  id="dest-select"
                  aria-label="Destination Station"
                  value={destinationCode}
                  onChange={(e) => {
                    setDestinationCode(e.target.value);
                    updateUrlParams({ to: e.target.value });
                  }}
                  className="rounded-xl px-3 py-1.5 text-xs glass-panel text-[var(--text-primary)] max-w-[180px]"
                >
                  {stops.slice(1).map((s) => (
                    <option key={s.station.code} value={s.station.code}>
                      To: {s.station.code} — {s.station.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <details key={trainParam + dateParam}>
            <summary className="text-xs font-bold text-coral cursor-pointer select-none">
              Train {trainParam} · Change train
            </summary>
            <div className="pt-3">
              <TrainSearchPanel initialDate={dateParam} />
            </div>
          </details>
        </GlassCard>
      )}

      {/* Selected Boarding Summary Card */}
      {selectedBoardingStop && selectedDestStop && routeData && (
        <GlassCard className="p-4 border border-coral/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-coral/15 text-coral flex items-center justify-center shrink-0">
              <Train className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-[var(--text-primary)]">
                Your Segment: {selectedBoardingStop.station.name} ({selectedBoardingStop.station.code}) →{" "}
                {selectedDestStop.station.name} ({selectedDestStop.station.code})
              </div>
              <div className="text-[var(--text-muted)] mt-0.5">
                Boarding Dep: <strong>{selectedBoardingStop.scheduledDeparture} IST</strong> (Day{" "}
                {selectedBoardingStop.dayCount}) • Arrival:{" "}
                <strong>{selectedDestStop.scheduledArrival} IST</strong> (Day{" "}
                {selectedDestStop.dayCount})
                {segmentDistanceKm !== null ? ` • ${segmentDistanceKm} km` : ""}
              </div>
            </div>
          </div>
          {effectiveOriginDate !== dateParam && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
              Train origin start date: {effectiveOriginDate}
            </span>
          )}
        </GlassCard>
      )}

      {/* Main Content Area */}
      {isLoading ? (
        <div className="space-y-6">
          <LoadingSkeleton variant="card" className="h-64" />
          <LoadingSkeleton variant="card" className="h-40" />
          <LoadingSkeleton variant="timeline" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Live Status OR Honest Error / Timetable Notice */}
          {status ? (
            <>
              <LiveStatusCard
                status={status}
                onRefresh={() => fetchTrainData(true)}
                isRefreshing={isRefreshing}
                autoRefreshActive={autoRefresh}
                onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
              />
              <JourneyProgressCard status={status} />
            </>
          ) : statusError ? (
            routeData ? (
              <GlassCard className="p-5 md:p-6 border border-amber-500/35 bg-amber-500/5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="font-extrabold text-base text-[var(--text-primary)]">
                        {routeData.trainNumber} — {routeData.trainName} (Scheduled Timetable)
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        <strong>Live running status unavailable:</strong> {statusError}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        Showing verified static timetable ({routeData.source.name}{" "}
                        {routeData.source.code} → {routeData.destination.name}{" "}
                        {routeData.destination.code}) without fabricated delays or positions.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        toggleFavourite({
                          trainNumber: routeData.trainNumber,
                          trainName: routeData.trainName,
                          sourceCode: routeData.source.code,
                          sourceName: routeData.source.name,
                          destinationCode: routeData.destination.code,
                          destinationName: routeData.destination.name,
                        })
                      }
                      aria-label={
                        isFavourite(routeData.trainNumber)
                          ? "Remove from favourites"
                          : "Add to favourites"
                      }
                      className="p-2 rounded-xl glass-panel text-[var(--text-muted)] hover:text-coral cursor-pointer"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          isFavourite(routeData.trainNumber) ? "fill-coral text-coral" : ""
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => fetchTrainData(false)}
                      className="px-3 py-1.5 rounded-xl glass-panel text-xs font-bold hover:text-coral cursor-pointer"
                    >
                      Retry
                    </button>
                    <a
                      href="https://enquiry.indianrail.gov.in/mntes/"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-coral text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <span>Check NTES</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </GlassCard>
            ) : (
              <div className="text-center space-y-3">
                <ErrorState
                  title="Train Status Unavailable"
                  message={statusError}
                  onRetry={() => fetchTrainData(false)}
                />
                <a
                  href="https://enquiry.indianrail.gov.in/mntes/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-coral underline inline-flex items-center gap-1"
                >
                  Verify on NTES <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )
          ) : null}

          {/* Route Timeline & Map (shown whenever routeData exists, even if live status failed!) */}
          {stops.length > 0 ? (
            <>
              <div className="flex flex-wrap gap-3 items-center justify-between pt-2">
                <h3 className="font-extrabold text-xl text-[var(--text-primary)]">
                  Station Progression & Route ({stops.length} stops)
                </h3>
                <GlassTabs
                  tabs={[
                    {
                      id: "timeline",
                      label: "Timeline",
                      icon: <ListOrdered className="w-4 h-4" />,
                    },
                    {
                      id: "map",
                      label: "Route map",
                      icon: <Map className="w-4 h-4" />,
                    },
                  ]}
                  activeTab={activeView}
                  onChange={(id) => setActiveView(id as "timeline" | "map")}
                />
              </div>

              {activeView === "timeline" ? (
                <GlassCard
                  variant="elevated"
                  className="p-4 md:p-6 border border-[var(--border-glass)]"
                >
                  <JourneyTimeline
                    stops={stops}
                    currentStopCode={
                      status?.lastReportedStation?.code || status?.currentStation?.code
                    }
                    previousStopCode={status?.previousStation?.code}
                    nextStopCode={status?.nextStation?.code}
                    boardingCode={boardingCode}
                    destinationCode={destinationCode}
                  />
                </GlassCard>
              ) : (
                <RailwayRouteMap
                  stops={stops}
                  currentStopCode={
                    stops.some(
                      (s) =>
                        s.station.code ===
                        (status?.lastReportedStation?.code || status?.currentStation?.code)
                    )
                      ? status?.lastReportedStation?.code || status?.currentStation?.code
                      : status?.previousStation?.code
                  }
                  isEstimatedLocation={status?.isEstimatedLocation}
                />
              )}
            </>
          ) : status ? (
            <div className="glass-panel rounded-xl p-5 text-sm text-[var(--text-secondary)]">
              Detailed stops unavailable from upstream feed.{" "}
              <a
                className="underline font-bold text-coral"
                target="_blank"
                rel="noreferrer"
                href="https://enquiry.indianrail.gov.in/mntes/"
              >
                Check the timetable on NTES ↗
              </a>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function TrainStatusPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="card" className="h-64" />}>
      <TrainStatusContent />
    </Suspense>
  );
}
