"use client";

import { useState, useEffect } from "react";

export interface FavouriteTrain {
  trainNumber: string;
  trainName: string;
  sourceCode: string;
  sourceName: string;
  destinationCode: string;
  destinationName: string;
  addedAt: string;
}

const STORAGE_KEY = "railtrack_favourites";

export function useFavourites() {
  const [favourites, setFavourites] = useState<FavouriteTrain[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setFavourites(JSON.parse(stored));
      }
    } catch {
      // Ignore localstorage errors
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveFavourites = (items: FavouriteTrain[]) => {
    setFavourites(items);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  };

  const isFavourite = (trainNumber: string) => {
    return favourites.some((item) => item.trainNumber === trainNumber);
  };

  const toggleFavourite = (train: {
    trainNumber: string;
    trainName: string;
    sourceCode: string;
    sourceName: string;
    destinationCode: string;
    destinationName: string;
  }) => {
    if (isFavourite(train.trainNumber)) {
      const filtered = favourites.filter(
        (item) => item.trainNumber !== train.trainNumber
      );
      saveFavourites(filtered);
    } else {
      const updated = [
        ...favourites,
        {
          ...train,
          addedAt: new Date().toISOString(),
        },
      ];
      saveFavourites(updated);
    }
  };

  return {
    favourites,
    isLoaded,
    isFavourite,
    toggleFavourite,
  };
}
