import React from "react";
import type { Metadata } from "next";
import { FavouritesClient } from "@/components/features/pages/FavouritesClient";

export const metadata: Metadata = {
  title: "Saved & Favourite Trains — RailTrack India",
  description: "Your locally bookmarked Indian Railway trains for quick status access.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function FavouritesPage() {
  return <FavouritesClient />;
}
