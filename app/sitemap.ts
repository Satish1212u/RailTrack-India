import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/config";
import {
  getIndexableStations,
  getSitemapCorridors,
  getVerifiedTrainNumbers,
} from "@/lib/seo/programmaticCatalog";

export const revalidate = 86400;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1.0,
    },
    {
      url: absoluteUrl("/train-status"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: absoluteUrl("/between-stations"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/station"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/pnr"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/agent"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/stations"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/trains-between"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/hi"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/hi/live-train-status"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/hi/pnr-status"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/contact"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: absoluteUrl("/data-sources"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/privacy-policy"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/disclaimer"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const verifiedTrainNumbers = getVerifiedTrainNumbers();
  const trainEntries: MetadataRoute.Sitemap = verifiedTrainNumbers.flatMap(
    (num) => [
      {
        url: absoluteUrl(`/train/${num}`),
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.85,
      },
      {
        url: absoluteUrl(`/hi/train/${num}`),
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.75,
      },
    ]
  );

  const stationEntries: MetadataRoute.Sitemap = getIndexableStations(450).map(
    (stn) => ({
      url: absoluteUrl(`/stations/${stn.code}`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    })
  );

  const corridorEntries: MetadataRoute.Sitemap = getSitemapCorridors(300).map(
    (corridor) => ({
      url: absoluteUrl(`/trains-between/${corridor.slug}`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    })
  );

  return [
    ...staticRoutes,
    ...trainEntries,
    ...stationEntries,
    ...corridorEntries,
  ];
}
