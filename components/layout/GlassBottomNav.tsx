"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Compass, Train, Building2, Bookmark, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { TranslationKey } from "@/lib/i18n/translations";

interface BottomNavConfig {
  href: string;
  translationKey: TranslationKey;
  defaultLabel: string;
  icon: any;
}

const BOTTOM_NAV_ITEMS: BottomNavConfig[] = [
  { href: "/", translationKey: "nav.home", defaultLabel: "Home", icon: Compass },
  { href: "/train-status", translationKey: "nav.liveStatus", defaultLabel: "Status", icon: Activity },
  { href: "/agent", translationKey: "nav.aiAgent", defaultLabel: "AI Agent", icon: Sparkles },
  { href: "/station", translationKey: "nav.stationBoard", defaultLabel: "Station", icon: Building2 },
  { href: "/favourites", translationKey: "nav.favourites", defaultLabel: "Saved", icon: Bookmark },
];

export const GlassBottomNav: React.FC = () => {
  const pathname = usePathname();
  const { t } = useLanguage();

  return (
    <div className="lg:hidden fixed bottom-3 left-4 right-4 z-50">
      <nav className="glass-panel-elevated rounded-2xl p-2 flex items-center justify-around border border-[var(--border-glass)] shadow-glass-lg">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all duration-200 select-none",
                isActive
                  ? "text-coral bg-coral/10 font-bold scale-105"
                  : "text-[var(--text-muted)] hover:text-coral"
              )}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] tracking-tight">
                {t(item.translationKey, item.defaultLabel)}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
