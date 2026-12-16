# RailTrack India

Real-time Indian Railway tracking web application built with Next.js 16 (App Router, webpack), TypeScript, Tailwind CSS, Zod, and Lucide React.

## Key Capabilities

- **Authorized Real-Time RailRadar Integration (`lib/providers/railRadar.ts`)** with composite failover adapter (`lib/providers/index.ts`) and honest `503 CREDENTIALS_REQUIRED` fallback via `CatalogRailwayProvider` (`lib/providers/catalogProvider.ts`) — never fabricates delays, locations, ETAs, or GPS positions.
- **IST Journey Date & Timezone Engine (`lib/time/ist.ts`)**: `Asia/Kolkata` helpers, Yesterday / Today / Tomorrow quick selectors, custom dates, Origin Date vs. Boarding Date support, and journey window validation (`FUTURE`, `IN_PROGRESS`, `COMPLETED`).
- **5,142-Train & 8,994-Station Search Catalog (`lib/data/` & `lib/search/catalogSearch.ts`)**: Typo-tolerant autocomplete supporting train numbers, full/partial train names, station codes, and Hindi/Devanagari & Hinglish aliases with `AbortController` request cancellation, debouncing, and keyboard navigation (`ArrowDown`/`ArrowUp`/`Enter`/`Escape`).
- **Live Train Status & Interactive Route Map (`app/train-status/page.tsx`)**: Vertical timeline distinguishing `observed` vs `predicted` stops, nullable delays (`"Delay unavailable"` when omitted), boarding & destination segment selectors synced to shareable URLs, 45-second visibility-aware polling, manual refresh, and stale-data warnings.
- **Station Boards, Between Stations, PNR, Favourites & AI Assistant**: Live station arrival/departure boards (`/station`), corridor lookup (`/between-stations`), PNR lookup with official Indian Railways NTES/PNR handoff (`/pnr`), saved favourites (`/favourites`), bilingual EN/HI UI, Dark/Light themes, and verified Hinglish assistant (`/agent`).

## Local Setup & Run Commands

1. Install dependencies cleanly:
   ```powershell
   npm ci
   ```
   *(If Windows reports a transient file lock on `npm ci`, stop running Node processes and re-run `npm ci`, or run `npm install`.)*

2. Configure server-side credentials (never commit `.env` or `.env.local` and never expose keys via `NEXT_PUBLIC_*`):
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Edit `.env.local` and set `RAILWAY_PROVIDER=railradar` with your valid `RAILRADAR_API_KEY`.
   - With no API keys configured, `CatalogRailwayProvider` serves catalog search, full timetables, and between-stations schedules while `/api/trains/status` returns HTTP `503 CREDENTIALS_REQUIRED` rather than fake live positions.
   - Set `RAILWAY_PROVIDER=mock` only if you intentionally want deterministic offline fixture simulation.

3. Run verification & production server:
   ```powershell
   npx tsc --noEmit
   npm test
   npm run build
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. Automated browser verification (Playwright + local Chrome against a running production server):
   ```powershell
   npm run build
   # In a separate terminal or background process:
   npx next start -p 3000 -H 127.0.0.1
   # Then run:
   node test/e2e-playwright.mjs
   ```

## Vercel Deployment Instructions

1. Push only the clean `railway/` source directory to a private Git repository (**exclude** `.env`, `.env.local`, `node_modules`, `.next`, backups, and temporary scratch files).
2. Create a new project on Vercel using the **Next.js** framework preset and **Node.js 22+**.
3. Configure **Server Environment Variables** in Vercel Project Settings -> Environment Variables (matching `.env.example`):
   - `RAILWAY_PROVIDER=railradar`
   - `RAILRADAR_API_KEY=<your server-side key>`
   - `RAILRADAR_API_BASE_URL=https://api.railradar.in`
   - `RAILWAY_API_TIMEOUT_MS=8000`
4. Keep **Output Directory / Build Command** as default (`npm run build`). Do **not** configure `output: "export"` static export because live API routes (`/api/**`) require server runtime execution.
5. Deploy and run the post-deploy checks below.

## Production Deployment Checklist

- [ ] Verify `/api/health` returns `200 OK` with `"hasLiveCredentials": true` and `"activeLiveProvider": "railradar"`.
- [ ] Verify `/train-status?train=12566` displays live status, observed vs predicted timings, and route timeline without stale fixture data.
- [ ] Confirm `/api/trains/status?train=99` returns `400 INVALID_REQUEST` and `/train-status?train=99999` shows a clean error UI.
- [ ] Confirm `.env` / `.env.local` keys are absent from client bundles (`NEXT_PUBLIC_*` unused) and excluded from version control.
- [ ] Configure edge/API rate limiting aligned with your RailRadar plan quota (free tier allows ~15 requests/minute; built-in caches TTL 45s for live train status and 30s for station boards).
- [ ] Review live coverage notes in [TEST-REPORT.md](TEST-REPORT.md) before launch.
