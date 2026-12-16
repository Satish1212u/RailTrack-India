"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Compass,
  Train,
  Building2,
  Bookmark,
  Menu,
  X,
  Sparkles,
  Ticket,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TranslationKey } from "@/lib/i18n/translations";

interface NavItemConfig {
  href: string;
  translationKey: TranslationKey;
  defaultLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_CONFIG: NavItemConfig[] = [
  { href: "/", translationKey: "nav.home", defaultLabel: "Home", icon: Compass },
  { href: "/train-status", translationKey: "nav.liveStatus", defaultLabel: "Live Status", icon: Activity },
  { href: "/between-stations", translationKey: "nav.betweenStations", defaultLabel: "Between Stations", icon: Train },
  { href: "/station", translationKey: "nav.stationBoard", defaultLabel: "Station Board", icon: Building2 },
  { href: "/pnr", translationKey: "nav.pnr", defaultLabel: "PNR Status", icon: Ticket },
  { href: "/agent", translationKey: "nav.aiAgent", defaultLabel: "AI Agent", icon: Sparkles },
  { href: "/favourites", translationKey: "nav.favourites", defaultLabel: "Favourites", icon: Bookmark },
];

export const GlassNavbar: React.FC = () => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-50 w-full px-4 py-3 md:px-8">
      <div className="max-w-7xl mx-auto rounded-2xl glass-panel-elevated px-3 sm:px-4 py-2.5 flex items-center justify-between border border-[var(--border-glass)]">
        <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink-0">
          <div className="hidden min-[375px]:flex w-10 h-10 rounded-xl bg-navy dark:bg-coral/20 items-center justify-center text-coral shadow-coral-glow border border-coral/30 group-hover:scale-105 transition-transform duration-200">
            <Train className="w-5 h-5 text-coral" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm md:text-lg tracking-tight text-[var(--text-primary)] flex items-center gap-1.5">
              RailTrack <span className="text-coral">India</span>
            </span>
            <span className="text-[10px] tracking-wide text-[var(--text-muted)] hidden sm:inline">
              {t("brand.tagline", "Track your train. Know your journey.")}
            </span>
          </div>
        </Link>

        <nav className="hidden xl:flex items-center gap-1 bg-[var(--bg-surface)] px-2 py-1 rounded-xl border border-[var(--border-glass)]">
          {NAV_CONFIG.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap",
                  isActive
                    ? "bg-coral text-white shadow-coral-glow"
                    : "text-[var(--text-secondary)] hover:text-coral hover:bg-coral/10"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {t(item.translationKey, item.defaultLabel)}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-xl glass-panel text-[var(--text-secondary)] hover:text-coral cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="xl:hidden mt-2 rounded-2xl glass-panel-elevated p-3 border border-[var(--border-glass)] flex flex-col gap-1.5">
          {NAV_CONFIG.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-coral text-white shadow-coral-glow"
                    : "text-[var(--text-secondary)] hover:text-coral hover:bg-coral/10"
                )}
              >
                <Icon className="w-4 h-4" />
                {t(item.translationKey, item.defaultLabel)}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};
