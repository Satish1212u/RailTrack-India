"use client";

import { useState, useEffect } from "react";

export interface RecentSearchItem {
  id: string;
  query: string;
  type: "train" | "station";
  title: string;
  subtitle?: string;
  timestamp: string;
}

const STORAGE_KEY = "railtrack_recent_searches";
const MAX_RECENTS = 6;

export function useRecentSearches() {
  const [recents, setRecents] = useState<RecentSearchItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setRecents(JSON.parse(stored));
      }
    } catch {
      // Ignore
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const addRecent = (item: Omit<RecentSearchItem, "id" | "timestamp">) => {
    setRecents((prev) => {
      const filtered = prev.filter((r) => r.query !== item.query);
      const nextList = [
        {
          ...item,
          id: `${item.query}-${Date.now()}`,
          timestamp: new Date().toISOString(),
        },
        ...filtered,
      ].slice(0, MAX_RECENTS);

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
      return nextList;
    });
  };

  const clearRecents = () => {
    setRecents([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return {
    recents,
    isLoaded,
    addRecent,
    clearRecents,
  };
}
