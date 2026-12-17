import {
  BRAND_NAME,
  DEVELOPER_NAME,
  SITE_URL,
  absoluteUrl,
} from "./config";
import { StationReference, TrainRouteResult, TrainsBetweenResult } from "@/types/railway";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildOrganizationAndWebsiteSchemas() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/opengraph-image`,
      description:
        "Independent Indian Railway information and live train running status enquiry platform built for fast timetable, station board, and corridor lookups.",
      founder: {
        "@type": "Person",
        name: DEVELOPER_NAME,
        jobTitle: "Developer & Automation Engineer",
      },
      sameAs: ["https://github.com/Satish1212u/RailTrack-India"],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: BRAND_NAME,
      inLanguage: ["en-IN", "hi-IN"],
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

export function buildWebApplicationSchema(params: {
  name: string;
  description: string;
  path: string;
  inLanguage?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: params.name,
    description: params.description,
    url: absoluteUrl(params.path),
    applicationCategory: "TravelApplication",
    operatingSystem: "All",
    inLanguage: params.inLanguage || "en-IN",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    provider: {
      "@id": `${SITE_URL}/#organization`,
    },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildFaqSchema(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildTrainTripSchema(route: TrainRouteResult, path: string) {
  const firstStop = route.stops[0];
  const lastStop = route.stops[route.stops.length - 1];

  return {
    "@context": "https://schema.org",
    "@type": "TrainTrip",
    name: `${route.trainNumber} ${route.trainName}`,
    trainNumber: route.trainNumber,
    trainName: route.trainName,
    url: absoluteUrl(path),
    departureStation: {
      "@type": "TrainStation",
      name: `${route.source.name} (${route.source.code})`,
      identifier: route.source.code,
    },
    arrivalStation: {
      "@type": "TrainStation",
      name: `${route.destination.name} (${route.destination.code})`,
      identifier: route.destination.code,
    },
    departureTime: firstStop?.scheduledDeparture || undefined,
    arrivalTime: lastStop?.scheduledArrival || undefined,
    provider: {
      "@id": `${SITE_URL}/#organization`,
    },
  };
}

export function buildTrainStationSchema(
  station: StationReference,
  path: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "TrainStation",
    name: `${station.name} (${station.code})`,
    identifier: station.code,
    url: absoluteUrl(path),
    address: {
      "@type": "PostalAddress",
      addressRegion: station.state || undefined,
      addressCountry: "IN",
    },
    geo: station.coordinates
      ? {
          "@type": "GeoCoordinates",
          latitude: station.coordinates.latitude,
          longitude: station.coordinates.longitude,
        }
      : undefined,
  };
}

export function buildRouteItemListSchema(
  from: StationReference,
  to: StationReference,
  trains: TrainsBetweenResult[],
  path: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Trains between ${from.name} (${from.code}) and ${to.name} (${to.code})`,
    url: absoluteUrl(path),
    numberOfItems: trains.length,
    itemListElement: trains.slice(0, 20).map((t, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${t.trainNumber} ${t.trainName}`,
      url: absoluteUrl(`/train/${t.trainNumber}`),
    })),
  };
}
