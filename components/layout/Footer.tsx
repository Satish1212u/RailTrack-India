"use client";

import React from "react";
import Link from "next/link";
import { Train, ShieldCheck, Heart, ExternalLink } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="w-full mt-20 border-t border-[var(--border-glass)] bg-[var(--bg-surface)] py-12 px-6 md:px-12 backdrop-blur-md pb-24 lg:pb-12">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
        <div className="flex flex-col max-w-sm">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-navy dark:bg-coral/20 flex items-center justify-center text-coral">
              <Train className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-lg text-[var(--text-primary)]">
              {t("brand.name")}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
            {t("brand.tagline")} {t("footer.tagline")}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{t("footer.disclaimer")}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
          <div>
            <h4 className="font-bold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              {t("footer.features")}
            </h4>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li>
                <Link href="/train-status" className="hover:text-coral transition-colors">
                  {t("nav.liveStatus")}
                </Link>
              </li>
              <li>
                <Link href="/station" className="hover:text-coral transition-colors">
                  {t("nav.stationBoard")}
                </Link>
              </li>
              <li>
                <Link href="/between-stations" className="hover:text-coral transition-colors">
                  {t("nav.betweenStations")}
                </Link>
              </li>
              <li>
                <Link href="/favourites" className="hover:text-coral transition-colors">
                  {t("nav.favourites")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              {t("footer.popular")}
            </h4>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li>
                <Link href="/train-status?train=12951" className="hover:text-coral transition-colors">
                  12951 Mumbai Rajdhani
                </Link>
              </li>
              <li>
                <Link href="/train-status?train=12002" className="hover:text-coral transition-colors">
                  12002 Bhopal Shatabdi
                </Link>
              </li>
              <li>
                <Link href="/train-status?train=22436" className="hover:text-coral transition-colors">
                  22436 Vande Bharat
                </Link>
              </li>
              <li>
                <Link href="/train-status?train=12301" className="hover:text-coral transition-colors">
                  12301 Howrah Rajdhani
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              {t("footer.standards")}
            </h4>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li className="text-[var(--text-muted)]">{t("footer.zeroSynthetic")}</li>
              <li className="text-[var(--text-muted)]">{t("footer.verifiedAttribution")}</li>
              <li className="text-[var(--text-muted)]">{t("footer.serverIsolation")}</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-[var(--border-glass)] flex flex-col sm:flex-row items-center justify-between text-[11px] text-[var(--text-muted)] gap-3">
        <span>© {new Date().getFullYear()} {t("footer.allRights")}</span>
        <span className="flex items-center gap-1">
          {t("footer.precision")}
        </span>
      </div>
    </footer>
  );
};
