"use client";

import React from "react";
import Link from "next/link";
import { Train, ShieldCheck } from "lucide-react";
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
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
                <Link href="/pnr" className="hover:text-coral transition-colors">
                  {t("nav.pnr")}
                </Link>
              </li>
              <li>
                <Link href="/hi" className="hover:text-coral transition-colors">
                  हिंदी पोर्टल (Hindi)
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
                <Link href="/train/12566" className="hover:text-coral transition-colors">
                  12566 Bihar Sampark Kranti
                </Link>
              </li>
              <li>
                <Link href="/train/12951" className="hover:text-coral transition-colors">
                  12951 Mumbai Rajdhani
                </Link>
              </li>
              <li>
                <Link href="/train/12002" className="hover:text-coral transition-colors">
                  12002 Bhopal Shatabdi
                </Link>
              </li>
              <li>
                <Link href="/train/22436" className="hover:text-coral transition-colors">
                  22436 Vande Bharat
                </Link>
              </li>
              <li>
                <Link href="/stations" className="hover:text-coral transition-colors">
                  All Stations Directory
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              Platform & Trust
            </h4>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li>
                <Link href="/about" className="hover:text-coral transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/data-sources" className="hover:text-coral transition-colors">
                  Data Sources
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-coral transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-coral transition-colors">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[var(--text-primary)] uppercase tracking-wider mb-3">
              Legal & Policies
            </h4>
            <ul className="space-y-2 text-[var(--text-secondary)]">
              <li>
                <Link href="/privacy-policy" className="hover:text-coral transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-coral transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/trains-between" className="hover:text-coral transition-colors">
                  Railway Corridors
                </Link>
              </li>
              <li className="text-[var(--text-muted)] text-[11px]">
                {t("footer.zeroSynthetic")}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-[var(--border-glass)] flex flex-col sm:flex-row items-center justify-between text-[11px] text-[var(--text-muted)] gap-3">
        <span>
          © {new Date().getFullYear()} {t("footer.allRights")} • Built by{" "}
          <Link href="/about" className="font-semibold text-[var(--text-primary)] hover:text-coral">
            Satish Gupta
          </Link>{" "}
          (Developer & Automation Engineer)
        </span>
        <span className="flex items-center gap-1">
          {t("footer.precision")}
        </span>
      </div>
    </footer>
  );
};
