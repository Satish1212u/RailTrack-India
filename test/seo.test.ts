import { describe, it, expect } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { CatalogRailwayProvider } from "@/lib/providers/catalogProvider";
import {
  getCorridorSeoProfile,
  getStationSeoProfile,
  isTrainPageIndexable,
  parseCorridorSlug,
} from "@/lib/seo/programmaticCatalog";
import {
  buildFaqSchema,
  buildOrganizationAndWebsiteSchemas,
  buildTrainTripSchema,
} from "@/lib/seo/schema";

describe("Technical & Programmatic SEO Architecture", () => {
  it("generates a clean XML sitemap excluding thin/private routes", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.length).toBeGreaterThan(200);
    expect(urls).toContain("https://railtrackindia.vercel.app");
    expect(urls).toContain("https://railtrackindia.vercel.app/train-status");
    expect(urls).toContain("https://railtrackindia.vercel.app/hi");
    expect(urls).toContain("https://railtrackindia.vercel.app/hi/live-train-status");
    expect(urls).toContain("https://railtrackindia.vercel.app/train/12566");
    expect(urls).toContain("https://railtrackindia.vercel.app/hi/train/12566");
    expect(urls).toContain("https://railtrackindia.vercel.app/stations/NDLS");
    expect(urls).toContain(
      "https://railtrackindia.vercel.app/trains-between/ndls-to-dbg"
    );
    expect(urls).toContain("https://railtrackindia.vercel.app/about");
    expect(urls).toContain("https://railtrackindia.vercel.app/data-sources");

    // Must never index private search, favourites, APIs, or PNR query URLs
    expect(urls.some((u) => u.includes("/search"))).toBe(false);
    expect(urls.some((u) => u.includes("/favourites"))).toBe(false);
    expect(urls.some((u) => u.includes("/api/"))).toBe(false);
    expect(urls.some((u) => u.includes("?pnr="))).toBe(false);
  });

  it("configures robots.txt rules to block search spam, favourites, PNR queries, and API routes", () => {
    const config = robots();
    const firstRule = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(firstRule.allow).toBe("/");
    expect(firstRule.disallow).toEqual(
      expect.arrayContaining(["/api/", "/search", "/favourites", "/pnr?*"])
    );
    expect(config.sitemap).toBe("https://railtrackindia.vercel.app/sitemap.xml");
  });

  it("marks verified multi-stop trains indexable and blocks thin endpoint-only catalog trains from indexing", async () => {
    const catalogProvider = new CatalogRailwayProvider();
    const verified12566 = await catalogProvider.getTrainRoute("12566");
    const sparse01101 = await catalogProvider.getTrainRoute("01101");

    expect(verified12566.stops.length).toBeGreaterThanOrEqual(16);
    expect(isTrainPageIndexable(verified12566)).toBe(true);

    expect(sparse01101.stops.length).toBeLessThan(3);
    expect(isTrainPageIndexable(sparse01101)).toBe(false);
  });

  it("computes rich indexable profiles for major stations and corridors while rejecting invalid slugs", () => {
    const ndls = getStationSeoProfile("ndls");
    expect(ndls).not.toBeNull();
    expect(ndls?.isIndexable).toBe(true);
    expect(ndls?.station.code).toBe("NDLS");
    expect(ndls?.totalConnectedCount).toBeGreaterThanOrEqual(10);

    expect(parseCorridorSlug("NDLS-to-DBG")).toEqual({
      fromCode: "NDLS",
      toCode: "DBG",
    });
    expect(parseCorridorSlug("ndls-to-ndls")).toBeNull();

    const corridor = getCorridorSeoProfile("NDLS", "DBG");
    expect(corridor).not.toBeNull();
    expect(corridor?.slug).toBe("ndls-to-dbg");
    expect(corridor?.isIndexable).toBe(true);
    expect(corridor?.trains.some((t) => t.trainNumber === "12566")).toBe(true);
  });

  it("builds valid Organization, WebSite SearchAction, TrainTrip, and FAQPage structured data", async () => {
    const schemas = buildOrganizationAndWebsiteSchemas();
    expect(schemas[0]["@type"]).toBe("Organization");
    expect(schemas[0].founder.name).toBe("Satish Gupta");
    expect(schemas[1]["@type"]).toBe("WebSite");

    const route = await new CatalogRailwayProvider().getTrainRoute("12566");
    const trip = buildTrainTripSchema(route, "/train/12566");
    expect(trip["@type"]).toBe("TrainTrip");
    expect(trip.trainNumber).toBe("12566");

    const faqSchema = buildFaqSchema([
      { question: "Test Q?", answer: "Test A." },
    ]);
    expect(faqSchema["@type"]).toBe("FAQPage");
    expect(faqSchema.mainEntity).toHaveLength(1);
  });
});
