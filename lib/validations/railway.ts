import { z } from "zod";
import { parseCalendarDate } from "@/lib/time/ist";

export const trainNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{5}$/, "Train number must be exactly 5 digits");

export const stationCodeSchema = z
  .string()
  .trim()
  .min(1, "Station code is required")
  .regex(/^[A-Za-z0-9]+$/, "Use valid station code characters")
  .max(8, "Station code cannot exceed 8 characters")
  .toUpperCase();

export const dateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((v) => parseCalendarDate(v) !== null, "Invalid calendar date")
  .optional();

export const pnrSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "PNR number must be exactly 10 digits");

export const trainStatusQuerySchema = z.object({
  train: trainNumberSchema,
  date: dateSchema,
});

export const stationBoardQuerySchema = z.object({
  code: stationCodeSchema,
  type: z.enum(["arrivals", "departures", "all"]).default("all"),
});

export const trainsBetweenQuerySchema = z.object({
  from: stationCodeSchema,
  to: stationCodeSchema,
  date: dateSchema,
});

export const searchTrainQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(80),
});

export const trainLookupQuerySchema = z.object({
  number: trainNumberSchema,
});
