import React from "react";
import type { Metadata } from "next";
import { SearchClient } from "@/components/features/pages/SearchClient";

export const metadata: Metadata = {
  title: "Search Trains Catalog — RailTrack India",
  description:
    "Search Indian Railway trains by train number, full or partial train name, station code, or Hindi name.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SearchPage() {
  return <SearchClient />;
}
