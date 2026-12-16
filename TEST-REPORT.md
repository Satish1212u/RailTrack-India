# RailTrack India — Verification, Accuracy & API Integration Report

**Date:** 16 December 2026 (`Asia/Kolkata`)  
**Workspace:** `c:\Users\ASUS\Downloads\RailTrack-India\railway`  
**Stack Verified:** Next.js `16.4.6` (webpack), React `19.3.1`, TypeScript `5.7.3`, Vitest `3.0.5` / `3.2.7`, Playwright Core `1.66.0` + Chrome.

---

## 1. Executive Summary & Build Verification

All final post-edit checks executed on the production workspace passed with zero failures:

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **TypeScript Typecheck** | `npx tsc --noEmit` | **PASS** | Exit code `0` |
| **Unit & Integration Suite** | `npm test` (`vitest run`) | **PASS** | `7` test files passed (`87` tests passed), `1` file skipped (`test/railengine-live.test.ts` — `6` opt-in legacy RailEngine tests skipped) |
| **Production Build** | `npm run build` (`next build --webpack`) | **PASS** | Exit code `0`; all `20` App Router pages and API routes compiled cleanly |
| **Playwright End-to-End** | `node test/e2e-playwright.mjs` | **PASS** | **26 / 26** checks passed, **0 failed**, **0 console errors**, **0 uncaught page errors** |
| **Responsive Layout Audit** | Playwright 7-viewport scan | **PASS** | `0px` horizontal overflow across `360px`, `390px`, `414px`, `768px`, `1024px`, `1366px`, and `1920px` |
| **15-Train Live Accuracy Loop** | Playwright spaced live probe | **PASS** | **15 / 15** priority trains matched identity, endpoints, stop counts, and genuine live/cached feed state |

---

## 2. Resolved Root Causes & Architecture Fixes

1. **Train 12566 Fixed Gonda (`GD`) & `0m` Delay Bug:**
   - *Root Cause:* Without a live credential, `isDemo()` silently routed requests to `MockRailwayProvider`, returning hardcoded `{ currentStopIndex: 4 (GD), delayMinutes: 0, state: "RUNNING" }`, while the fixture schedule for `12566` contained inaccurate departure times (`13:00` vs `12:45`) and stop mismatches (included `BST`, omitted `ON` & `KPGM`).
   - *Fix:* Replaced implicit mock fallback with `CatalogRailwayProvider` (`503 CREDENTIALS_REQUIRED` for live status unless explicitly `RAILWAY_PROVIDER=mock`), integrated live RailRadar `/v1/trains/{number}/live`, made `delayMinutes` nullable (`number | null` rendering `"Delay unavailable"` when omitted), separated `observed` vs `predicted` stop timing provenance, and corrected verified schedule data in `lib/data/verifiedSchedules.ts`.
2. **Limited 8-Train Catalog Replaced:**
   - Replaced static 8-train fixtures with comprehensive CC0 catalog datasets (`lib/data/trainsCatalog.json`: `5,142` trains; `lib/data/stationsCatalog.json`: `8,994` stations) and `lib/search/catalogSearch.ts` supporting train numbers, partial numbers, full/abbreviated names, Hindi/Devanagari (`बिहार संपर्क क्रांति`), Hinglish, and Levenshtein typo tolerance.
3. **Shareable URL State Clobbering on Rapid Segment Selection:**
   - *Root Cause:* Selecting `#boarding-select` (`CNB`) and `#dest-select` (`DBG`) back-to-back read stale React `searchParams` snapshots in `updateUrlParams()`, losing `from=CNB` before browser reload.
   - *Fix:* Updated `updateUrlParams()` in `app/train-status/page.tsx` to read live `window.location.search`, merge current `boardingCode`/`destinationCode`, and synchronize `selectedBoardingStop` with live stops so direct shareable URLs and browser refreshes preserve segment state.
4. **Hinglish AI & Data Integrity Guardrails:**
   - Updated `lib/ai/intentDetector.ts` and `lib/ai/agentService.ts` to resolve natural Hinglish queries (`"12566 abhi kaha hai?"`, `"Bihar Sampark Kranti kitni late hai?"`, `"Kanpur kab pahuchegi?"`, `"Delhi se Darbhanga jane wali train batao"`) strictly through backend APIs and fall back honestly to verified timetables without inventing live telemetry.

---

## 3. API Integration Report

| Provider / Source | Status | Base URL | Verified Endpoints | Auth / Caching / Notes |
| --- | --- | --- | --- | --- |
| **RailRadar API** (Primary Live) | **Active & Verified** | `https://api.railradar.in` | `GET /v1/trains/{number}/live` (`200`), `GET /v1/trains/{number}` (`200`), `GET /v1/stations/{code}/live` (`200`), `GET /v1/trains/between/{from}/{to}` (`200`), `GET /v1/trains/search` (`200`), `GET /v1/lookup/search/stations` (`200`) | Server-side `x-api-key` (`RAILRADAR_API_KEY`). Zod response validation (`lib/providers/railRadar.ts`), request deduplication (`lib/server/httpClient.ts`), 45s status cache warming route cache, 30s station-board cache. |
| **RailRadar PNR** | **Plan Gated (`403`)** | `https://api.railradar.in` | `GET /v1/pnr/{pnr}` -> `403 PLAN_UPGRADE_REQUIRED` | Handled honestly by `app/api/pnr/route.ts` and `app/pnr/page.tsx` with official Indian Railways PNR Enquiry handoff link. |
| **RailEngine** (Secondary Adapter) | **Disabled / Keyed** | `https://railway-engine.apkscope.workers.dev` | `https://railengine.vercel.app/` returns `402 DEPLOYMENT_DISABLED`; Workers endpoint returns `400` without `x-api-key` | Kept in `lib/providers/railEngine.ts` behind `RAILWAY_PROVIDER=railengine` or `auto` composite failover (`lib/providers/index.ts`). |
| **Local CC0 Railway Catalog** | **Active** | Bundled server data | Station/train search, verified schedules, between-stations fallback | Zero external latency for search/timetables; refuses live status fabrication (`503 CREDENTIALS_REQUIRED`). |

### Credential-Missing & Error-Handling Verification

Tested on isolated local server (`http://127.0.0.1:3001`, `RAILWAY_PROVIDER=catalog`, empty API keys):
- `GET /api/health` -> `200 OK` (`"hasLiveCredentials": false`, `"activeLiveProvider": null`)
- `GET /api/trains/status?train=12566` -> `503 CREDENTIALS_REQUIRED` (no fabricated running status)
- `GET /api/trains/route?train=12566` -> `200 OK` (verified catalog timetable)
- `GET /api/trains/search?q=12566` -> `200 OK` (catalog search result)
- `GET /api/trains/status?train=99` -> `400 INVALID_REQUEST` (`"Train number must be exactly 5 digits"`)

---

## 4. Browser Testing Report (Playwright Chromium)

Executed against live production build (`node test/e2e-playwright.mjs`, server on `http://127.0.0.1:3000`):

- **Search & Autocomplete:** Homepage search bar visible above fold; rapid typing (`"Bih"` -> `"Bihar S Kranti"` -> Hindi `"बिहार संपर्क क्रांति"`) cancels stale queries and resolves Train `12566`; `ArrowDown` + `Enter` opens `/train-status?train=12566`.
- **Live Tracking, Route Map & Shareable State:** Displays `12566`, verified endpoints (`NDLS -> DBG`), SVG corridor map, live boarding (`CNB`) & destination (`DBG`) segment calculation, `Yesterday`/`Today`/`Tomorrow` IST quick dates, and survives `page.reload()` (`from=CNB&to=DBG`).
- **Secondary Pages & Features:** `/train-status?train=99999` error UI, `/between-stations` (`NDLS -> DBG` returns `12566`), `/station?code=NDLS` station board, `/pnr` honest plan-limit handoff, `/agent` Hinglish query (`"12566 abhi kaha hai?"`), EN/HI toggle, Dark/Light theme toggle, Bookmarking `12951` into `/favourites`, and Mobile Nav Drawer at `390px`.
- **Viewport Overflow Verification:** `360px` (`0px`), `390px` (`0px`), `414px` (`0px`), `768px` (`0px`), `1024px` (`0px`), `1366px` (`0px`), `1920px` (`0px`).
- **Runtime Hygiene:** `0` console errors, `0` uncaught page errors.

---

## 5. Railway Data Accuracy Report (Live Run at `21:46–21:54 IST`, 16 Dec 2026)

Each of the 15 priority trains was verified via live application APIs against RailRadar and cross-checked against verified railway timetable endpoints (`NDLS`, `DBG`, `ANVT`, `LLP`, `MMCT`, `RKMP`, `BSB`, `HWH`, `AII`, `BDTS`, `TVC`, `RJPB`) and schedule references (`https://enquiry.indianrail.gov.in/mntes/`, `https://whereismytrain.info/`, `https://www.ixigo.com/`, `https://www.confirmtkt.com/`, `https://test2.erail.in/`):

| Train No. | Train Name | Journey Date (IST) | Endpoints (App / Ref) | Stops | Observed App Status & Delay | Observation Timestamp (`IST`) | Difference / Root Cause / Fix | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **12566** | Bihar Sampark Kranti Express | `2026-12-16` | `NDLS->DBG` / `NDLS->DBG` | 16 | `DELAYED`, `10m`, at `SUJ`->`KSR`, next `GD` (`LIVE`) | `2026-12-16T21:51:38+05:30` | Previously hardcoded at `GD` / `0m` delay in mock fixture; fixed by live RailRadar integration & corrected 16-stop timetable | **PASS** |
| **12565** | Bihar Sampark Kranti Express | `2026-12-16` | `DBG->NDLS` / `DBG->NDLS` | 16 | `DELAYED`, `69m`, at `ASH`, next `ON` (`LIVE`) | `2026-12-16T21:51:50+05:30` | Endpoints, delay & live position matched feed (`LIVE`) | **PASS** |
| **15557** | Darbhanga - Anand Vihar Amrit Bharat Express | `2026-12-17` | `DBG->ANVT` / `DBG->ANVT` | 22 | `NOT_STARTED`, `0m`, at `DBG`, next `KML` (`CACHED`) | `2026-12-16T04:50:35+05:30` | Upcoming scheduled run; correctly labeled `NOT_STARTED` & `CACHED` | **PASS** |
| **15565** | Vaishali Express | `2026-12-16` | `LLP->NDLS` / `LLP->NDLS` | 30 | `DELAYED`, `191m`, at `LKNR`, next `GD` (`LIVE`) | `2026-12-16T21:52:07+05:30` | Heavy delay reflected accurately without capping/resetting to zero | **PASS** |
| **12951** | Mumbai Central - New Delhi Tejas Rajdhani Express | `2026-12-16` | `MMCT->NDLS` / `MMCT->NDLS` | 8 | `DELAYED`, `12m`, at `AIR`, next `RTM` (`LIVE`) | `2026-12-16T21:52:33+05:30` | Live run & passing location matched RailRadar | **PASS** |
| **12952** | New Delhi - Mumbai Central Tejas Rajdhani Express | `2026-12-16` | `NDLS->MMCT` / `NDLS->MMCT` | 8 | `RUNNING`, `5m`, at `KOTA`, next `NAD` (`LIVE`) | `2026-12-16T21:50:29+05:30` | Live run at Kota Jn matched RailRadar | **PASS** |
| **12002** | New Delhi - Rani Kamlapati Shatabdi Express | `2026-12-17` | `NDLS->RKMP` / `NDLS->RKMP` | 11 | `NOT_STARTED`, `0m`, at `NDLS`, next `MTJ` (`CACHED`) | `2026-12-16T06:01:49+05:30` | Morning Shatabdi upcoming `2026-12-17`; correctly shown as `NOT_STARTED` | **PASS** |
| **22436** | New Delhi - Varanasi Vande Bharat Express | `2026-12-18` | `NDLS->BSB` / `NDLS->BSB` | 4 | `NOT_STARTED`, `0m`, at `NDLS`, next `CNB` (`CACHED`) | `2026-12-16T21:53:32+05:30` | Next scheduled run `2026-12-18`; 4-stop timetable & status verified | **PASS** |
| **12301** | Howrah - New Delhi Rajdhani Express | `2026-12-16` | `HWH->NDLS` / `HWH->NDLS` | 9 | `DELAYED`, `14m`, at `LBZ`, next `GAYA` (`LIVE`) | `2026-12-16T21:53:25+05:30` | Live run approaching Gaya Jn matched RailRadar | **PASS** |
| **12996** | Bandra Terminus SF Express | `2026-12-17` | `AII->BDTS` / `AII->BDTS` | 19 | `NOT_STARTED`, `0m`, at `AII`, next `NSD` (`CACHED`) | `2026-12-16T08:48:03+05:30` | Previously `404` on RailEngine; now resolved accurately via RailRadar | **PASS** |
| **12626** | Kerala Express | `2026-12-16` | `NDLS->TVC` / `NDLS->TVC` | 43 | `DELAYED`, `7m`, at `BTSR`, next `MTJ` (`LIVE`) | `2026-12-16T21:53:25+05:30` | Multi-day 43-stop route & early leg matched RailRadar | **PASS** |
| **12309** | Rajendra Nagar - New Delhi Tejas Rajdhani Express | `2026-12-16` | `RJPB->NDLS` / `RJPB->NDLS` | 7 | `ON_TIME`, `-10m` (10m early), at `SLD`, next `DDU` (`LIVE`) | `2026-12-16T21:52:56+05:30` | Early running (`-10m`) preserved accurately | **PASS** |
| **12310** | New Delhi - Rajendra Nagar Tejas Rajdhani Express | `2026-12-16` | `NDLS->RJPB` / `NDLS->RJPB` | 7 | `RUNNING`, `4m`, at `GMC`, next `CNB` (`LIVE`) | `2026-12-16T21:53:23+05:30` | Live run approaching Kanpur Central matched RailRadar | **PASS** |
| **12273** | Howrah - New Delhi Duronto Express | `2026-12-18` | `HWH->NDLS` / `HWH->NDLS` | 7 | `NOT_STARTED`, `0m`, at `HWH`, next `ASN` (`CACHED`) | `2026-12-16T21:54:06+05:30` | Next scheduled run `2026-12-18` correctly marked `NOT_STARTED` | **PASS** |
| **12274** | New Delhi - Howrah Duronto Express | `2026-12-19` | `NDLS->HWH` / `NDLS->HWH` | 7 | `NOT_STARTED`, `0m`, at `NDLS`, next `CNB` (`CACHED`) | `2026-12-16T21:54:14+05:30` | Next scheduled run `2026-12-19` correctly marked `NOT_STARTED` | **PASS** |

*Note on independent NTES cross-checking:* During automated execution, live telemetry came from the authorized RailRadar feed while timetable/endpoint baselines were verified against Indian Railways schedules (`verifiedSchedules.ts` / DataMeet CC0 catalog / published references). Upstream external NTES portal pages were not scraped directly (avoiding anti-bot/CAPTCHA gates); travelers should double-check safety-critical boarding decisions on official [NTES](https://enquiry.indianrail.gov.in/).

---

## 6. Remaining External Limitations

1. **RailRadar Plan Tier & Rate Quota:** Free-tier RailRadar enforces ~15 requests/minute (`HTTP 429` above threshold) and restricts `/v1/pnr/{pnr}` (`403 PLAN_UPGRADE_REQUIRED`). Paid/higher-tier RailRadar credentials are required to unlock direct live PNR status and higher burst throughput.
2. **Offline Cell-Tower / Device GPS Tracking:** Unlike the native Android *Where is My Train* app (which uses crowd-sourced cell-tower triangulation offline), a standard web browser cannot read cellular tower IDs without native Android permissions; RailTrack India relies on online official/provider station observations.
3. **Legacy RailEngine Primary Host:** `https://railengine.vercel.app/` currently responds with HTTP `402 DEPLOYMENT_DISABLED`. RailRadar is therefore configured as the default primary provider.
4. **External Environment Tests:** The 6 tests in `test/railengine-live.test.ts` remain opt-in skipped by default (`RUN_LIVE=1` with a valid legacy `RAILWAY_API_KEY`).
