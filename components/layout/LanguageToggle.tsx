"use client";

import React, { useState, useEffect } from "react";
import { Languages } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const LanguageToggle: React.FC = () => {
  const { language, toggleLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-9 px-1 sm:px-2.5 rounded-xl glass-panel flex items-center justify-center opacity-0" />
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={`Switch language to ${language === "en" ? "Hindi" : "English"}`}
      title={language === "en" ? "हिंदी में बदलें (Switch to Hindi)" : "Switch to English"}
      className="h-9 px-1 sm:px-2.5 rounded-xl glass-panel flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-coral hover:border-coral/40 transition-all duration-200 cursor-pointer shadow-sm group select-none"
    >
      <Languages className="hidden sm:block w-4 h-4 text-coral group-hover:scale-110 transition-transform shrink-0" />
      <div className="flex items-center gap-1 font-mono text-[11px]">
        <span
          className={`px-1 rounded transition-colors ${
            language === "en" ? "text-coral font-extrabold" : "text-[var(--text-muted)]"
          }`}
        >
          EN
        </span>
        <span className="text-[var(--text-muted)] opacity-40">|</span>
        <span
          className={`px-1 rounded transition-colors ${
            language === "hi" ? "text-coral font-extrabold" : "text-[var(--text-muted)]"
          }`}
        >
          हिं
        </span>
      </div>
    </button>
  );
};
