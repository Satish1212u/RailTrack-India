import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDelay(delayMinutes: number | null | undefined): {
  text: string;
  isDelayed: boolean;
  isUnknown: boolean;
  colorClass: string;
} {
  if (delayMinutes === null || delayMinutes === undefined || !Number.isFinite(delayMinutes)) {
    return {
      text: "Delay unavailable",
      isDelayed: false,
      isUnknown: true,
      colorClass: "text-[var(--text-muted)]",
    };
  }

  if (delayMinutes < 0) {
    const absMins = Math.abs(Math.round(delayMinutes));
    return {
      text: absMins === 0 ? "Right on time" : `${absMins}m early`,
      isDelayed: false,
      isUnknown: false,
      colorClass: "text-emerald-600 dark:text-emerald-400",
    };
  }

  if (delayMinutes === 0) {
    return {
      text: "Right on time",
      isDelayed: false,
      isUnknown: false,
      colorClass: "text-emerald-600 dark:text-emerald-400",
    };
  }

  const rounded = Math.round(delayMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;

  const text = hours > 0 ? `${hours}h ${minutes}m late` : `${minutes}m late`;

  return {
    text,
    isDelayed: true,
    isUnknown: false,
    colorClass: "text-coral",
  };
}

export function formatRelativeTime(dateString: string): string {
  if (!dateString) return "Update time unknown";
  try {
    const updated = new Date(dateString).getTime();
    if (!Number.isFinite(updated)) return "Update time unknown";
    const now = Date.now();
    const diffSec = Math.max(0, Math.floor((now - updated) / 1000));

    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return new Date(dateString).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
  } catch {
    return "Update time unknown";
  }
}
