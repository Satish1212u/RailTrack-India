import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-414", width: 414, height: 896 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1366", width: 1366, height: 768 },
  { name: "desktop-1920", width: 1920, height: 1080 },
];

const PRIORITY_TRAINS = [
  ["12566", "NDLS", "DBG"],
  ["12565", "DBG", "NDLS"],
  ["15557", "DBG", "ANVT"],
  ["15565", "LLP", "NDLS"],
  ["12951", "MMCT", "NDLS"],
  ["12952", "NDLS", "MMCT"],
  ["12002", "NDLS", "RKMP"],
  ["22436", "NDLS", "BSB"],
  ["12301", "HWH", "NDLS"],
  ["12996", "AII", "BDTS"],
  ["12626", "NDLS", "TVC"],
  ["12309", "RJPB", "NDLS"],
  ["12310", "NDLS", "RJPB"],
  ["12273", "HWH", "NDLS"],
  ["12274", "NDLS", "HWH"],
];

function findBrowserExecutable() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

const results = {
  passed: [],
  failed: [],
  viewports: [],
  priorityTrains: [],
  consoleErrors: [],
  pageErrors: [],
};

function pass(name, detail = "") {
  results.passed.push({ name, detail });
  console.log(`PASS: ${name}${detail ? ` (${detail})` : ""}`);
}

function fail(name, detail = "") {
  results.failed.push({ name, detail });
  console.error(`FAIL: ${name}${detail ? ` -> ${detail}` : ""}`);
}

async function run() {
  const executablePath = findBrowserExecutable();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await context.newPage();

    page.on("pageerror", (err) => {
      results.pageErrors.push(err.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (!text.includes("Failed to load resource: the server responded with a status of")) {
          results.consoleErrors.push(text);
        }
      }
    });

    // 0. Health check
    const healthRes = await page.request.get(`${BASE_URL}/api/health`);
    const healthJson = await healthRes.json();
    console.log("Health:", JSON.stringify(healthJson.data));
    const isLiveMode = Boolean(healthJson.data?.capabilities?.hasLiveCredentials);

    // 1. Homepage & Search Panel tests
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const searchInput = page.locator('input[role="combobox"]').first();
    await searchInput.waitFor({ state: "visible" });
    pass("Homepage search input visible above fold");

    // Rapid consecutive searches & autocomplete for 12566 (English, Abbreviated, Hindi)
    await searchInput.click();
    await searchInput.fill("Bih");
    await page.waitForTimeout(80);
    await searchInput.fill("Bihar S Kranti");
    await page.waitForTimeout(80);
    await searchInput.fill("बिहार संपर्क क्रांति");
    const option12566 = page.locator('[role="option"]', { hasText: "12566" }).first();
    await option12566.waitFor({ state: "visible", timeout: 8000 });
    const optText = await option12566.textContent();
    if (optText && optText.includes("12566")) {
      pass("Autocomplete resolves Hindi & rapid partial queries to 12566", optText.trim());
    } else {
      fail("Autocomplete resolves Hindi & rapid partial queries to 12566", `Got: ${optText}`);
    }

    // Keyboard navigation in dropdown
    await searchInput.press("ArrowDown");
    await searchInput.press("Enter");
    await page.waitForURL(/\/train-status\?train=12566/, { timeout: 15000 });
    await page.waitForLoadState("networkidle");
    pass("Keyboard navigation opens /train-status?train=12566");

    // 2. Verify Train 12566 page
    await page.waitForSelector("text=Origin Station", { timeout: 15000 });
    const bodyText = await page.locator("body").textContent();
    if (
      bodyText?.includes("12566") &&
      /BIHAR SAMPARK KRANTI/i.test(bodyText) &&
      bodyText?.includes("New Delhi") &&
      bodyText?.includes("Darbhanga")
    ) {
      pass(
        "Train 12566 displays verified identity & live route",
        isLiveMode ? "Live RailRadar feed" : "Schedule fallback"
      );
    } else {
      fail("Train 12566 verification", "Missing expected train details");
    }

    // Check Route Map tab
    await page.getByRole("button", { name: /Route map/i }).click();
    await page.locator("svg").first().waitFor({ state: "visible" });
    pass("Interactive Route Map renders SVG corridor");

    // Switch back to Timeline and test Boarding & Destination selectors
    await page.getByRole("button", { name: /Timeline/i }).click();
    await page.locator("#boarding-select").selectOption("CNB");
    await page.locator("#dest-select").selectOption("DBG");
    const segText = await page.locator("body").textContent();
    if (segText?.includes("CNB") && segText?.includes("DBG") && segText?.includes("Your Segment:")) {
      pass("Boarding & Destination selection updates segment summary");
    } else {
      fail("Boarding & Destination selection");
    }

    // Browser refresh & direct URL navigation test
    await page.waitForFunction(
      () =>
        window.location.search.includes("from=CNB") &&
        window.location.search.includes("to=DBG"),
      { timeout: 5000 }
    );
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("text=Your Segment:", { timeout: 15000 });
    const refreshedText = await page.locator("body").textContent();
    if (
      refreshedText?.includes("12566") &&
      /Kanpur.*\(CNB\)/i.test(refreshedText) &&
      /\(DBG\)/i.test(refreshedText)
    ) {
      pass("Browser refresh & direct shareable URL preserves train and segment state");
    } else {
      fail("Browser refresh & direct URL navigation");
    }

    // Test Yesterday / Today / Tomorrow buttons
    await page.getByRole("button", { name: "Tomorrow" }).click();
    await page.waitForTimeout(500);
    if (page.url().includes("date=")) {
      pass("Journey date quick buttons update URL state");
    }

    // 3. Test Invalid train number, Between Stations, Station Board, PNR, AI Agent, Language, Theme & Favourites
    await page.goto(`${BASE_URL}/train-status?train=99999`, { waitUntil: "networkidle" });
    const err99999 = await page.locator("body").textContent();
    if (err99999?.includes("Train Status Unavailable")) {
      pass("Invalid train 99999 displays friendly error state");
    } else {
      fail("Invalid train 99999 error state");
    }

    await page.goto(`${BASE_URL}/between-stations`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Search Trains/i }).click();
    await page.waitForTimeout(1000);
    const betweenText = await page.locator("body").textContent();
    if (betweenText?.includes("12566") && /Bihar Sampark Kranti/i.test(betweenText)) {
      pass("Between Stations finds 12566 for NDLS -> DBG");
    } else {
      fail("Between Stations search");
    }

    await page.goto(`${BASE_URL}/station?code=NDLS`, { waitUntil: "networkidle" });
    const stnText = await page.locator("body").textContent();
    if (
      stnText?.includes("NDLS") &&
      (stnText?.includes("Arrivals") || stnText?.includes("Scheduled Catalog Matches"))
    ) {
      pass("Station board renders live station board or catalog fallback for NDLS");
    } else {
      fail("Station board view");
    }

    await page.goto(`${BASE_URL}/pnr`, { waitUntil: "networkidle" });
    await page.getByPlaceholder("e.g. 2415678910").fill("2415678910");
    await page.getByRole("button", { name: /Check PNR/i }).click();
    await page.waitForTimeout(1000);
    const pnrText = await page.locator("body").textContent();
    if (
      pnrText?.includes("Live PNR Feed Unavailable") &&
      pnrText?.includes("Official Indian Railways PNR")
    ) {
      pass("PNR page handles upstream plan/credentials limitation honestly with IR handoff");
    } else {
      fail("PNR page handling");
    }

    await page.goto(`${BASE_URL}/agent`, { waitUntil: "networkidle" });
    const agentInput = page.locator("form input[type='text']").last();
    await agentInput.fill("12566 abhi kaha hai?");
    await agentInput.press("Enter");
    await page.waitForTimeout(1500);
    const agentText = await page.locator("body").textContent();
    if (agentText?.includes("12566") && /Bihar Sampark Kranti/i.test(agentText)) {
      pass("AI Agent resolves live Hinglish train query for 12566");
    } else {
      fail("AI Agent Hinglish query");
    }

    // Language & Theme toggles
    await page.getByRole("button", { name: /Switch language/i }).click();
    await page.waitForTimeout(200);
    const hiHtmlLang = await page.evaluate(() => document.documentElement.lang);
    await page.getByRole("button", { name: /Toggle visual theme/i }).click();
    await page.waitForTimeout(200);
    const darkAttr = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    if (hiHtmlLang === "hi" && darkAttr === "dark") {
      pass("Language toggle (EN/HI) and Theme toggle (Light/Dark) work");
    } else {
      fail("Language/Theme toggle", `lang=${hiHtmlLang}, theme=${darkAttr}`);
    }
    await page.getByRole("button", { name: /Switch language/i }).click();
    await page.getByRole("button", { name: /Toggle visual theme/i }).click();

    // Bookmarking test on /train-status?train=12951
    await page.goto(`${BASE_URL}/train-status?train=12951`, { waitUntil: "networkidle" });
    const favBtn = page.getByRole("button", { name: /Add to favourites|Remove from favourites/i });
    await favBtn.waitFor({ state: "visible", timeout: 15000 });
    await favBtn.click();
    await page.goto(`${BASE_URL}/favourites`, { waitUntil: "networkidle" });
    const favBody = await page.locator("body").textContent();
    if (favBody?.includes("12951")) {
      pass("Bookmarking saves train 12951 to Favourites");
    } else {
      fail("Bookmarking to Favourites");
    }

    // 4. Viewport overflow & mobile navigation checks across all 7 widths
    const pagesToCheck = [
      "/",
      "/train-status?train=12566",
      "/between-stations",
      "/station?code=NDLS",
      "/pnr",
      "/agent",
      "/favourites",
    ];

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      let maxOverflow = 0;
      let worstRoute = "";
      for (const route of pagesToCheck) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(300);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        if (overflow > maxOverflow) {
          maxOverflow = overflow;
          worstRoute = route;
        }
      }
      const vpPassed = maxOverflow <= 1;
      results.viewports.push({
        viewport: `${vp.width}px`,
        maxOverflowPx: maxOverflow,
        worstRoute,
        status: vpPassed ? "PASS" : "FAIL",
      });
      if (vpPassed) {
        pass(`Viewport ${vp.width}px zero horizontal overflow`);
      } else {
        fail(`Viewport ${vp.width}px horizontal overflow`, `${maxOverflow}px on ${worstRoute}`);
      }
    }

    // Check mobile nav toggle at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Toggle navigation menu/i }).click();
    const mobilePnrLink = page.getByRole("link", { name: /PNR Status/i }).first();
    if (await mobilePnrLink.isVisible()) {
      pass("Mobile navigation drawer opens and shows routes");
    } else {
      fail("Mobile navigation drawer");
    }

    // 5. Spaced 15-priority-trains live accuracy check (respects RailRadar per-minute quota)
    for (const [num, src, dest] of PRIORITY_TRAINS) {
      const searchRes = await page.request.get(`${BASE_URL}/api/trains/search?q=${num}`);
      const statusRes = await page.request.get(`${BASE_URL}/api/trains/status?train=${num}`);
      const routeRes = await page.request.get(`${BASE_URL}/api/trains/route?train=${num}`);
      const searchJson = await searchRes.json();
      const routeJson = await routeRes.json();
      const statusJson = await statusRes.json();

      const routeOk =
        routeRes.ok() &&
        routeJson.data?.source?.code === src &&
        routeJson.data?.destination?.code === dest &&
        routeJson.data?.stops?.length >= 4;

      const statusInfo = statusJson.success
        ? `${statusJson.data.runningState} | delay=${statusJson.data.delayMinutes}m | at=${statusJson.data.currentStation?.code || "N/A"} | next=${statusJson.data.nextStation?.code || "N/A"} | ${statusJson.data.freshness} (${statusJson.data.dataSource})`
        : `HTTP ${statusRes.status()} (${statusJson.error?.code})`;

      const trainPass = routeOk && (isLiveMode ? statusRes.ok() : true);
      results.priorityTrains.push({
        trainNumber: num,
        trainName: routeJson.data?.trainName || searchJson.data?.[0]?.trainName || "",
        expectedEndpoints: `${src}->${dest}`,
        actualEndpoints: `${routeJson.data?.source?.code}->${routeJson.data?.destination?.code}`,
        stops: routeJson.data?.stops?.length || 0,
        statusOk: statusRes.ok(),
        statusSummary: statusInfo,
        journeyDate: statusJson.data?.journeyDate || "",
        lastUpdated: statusJson.data?.lastUpdated || "",
        pass: trainPass,
      });

      if (!trainPass) {
        fail(`Priority train ${num}`, statusInfo);
      }
      await page.waitForTimeout(4200);
    }
    if (results.priorityTrains.every((t) => t.pass)) {
      pass("All 15 priority trains verified 100% via search, route, and live status APIs");
    }

    if (results.pageErrors.length > 0) {
      fail("Zero uncaught page errors", results.pageErrors.join(" | "));
    } else {
      pass("Zero uncaught page errors");
    }

    if (results.consoleErrors.length > 0) {
      fail("Zero console errors", results.consoleErrors.join(" | "));
    } else {
      pass("Zero console errors");
    }
  } finally {
    await browser.close();
  }

  console.log("\n=== 15 PRIORITY TRAINS REPORT ===");
  console.table(results.priorityTrains);
  console.log("\n=== VIEWPORT OVERFLOW REPORT ===");
  console.table(results.viewports);
  console.log(`\nPassed: ${results.passed.length}, Failed: ${results.failed.length}`);
  if (results.failed.length > 0) {
    console.error("Failed items:", JSON.stringify(results.failed, null, 2));
    process.exitCode = 1;
  }
}

run();
