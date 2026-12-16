"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Building2, Loader2 } from "lucide-react";
import { StationSearchResult } from "@/types/railway";
import { GlassInput } from "../ui/GlassInput";

interface StationAutocompleteInputProps {
  label: string;
  placeholder?: string;
  value: string;
  onChangeCode: (code: string) => void;
  required?: boolean;
}

export const StationAutocompleteInput: React.FC<StationAutocompleteInputProps> = ({
  label,
  placeholder = "Station name or code (e.g. NDLS, Darbhanga)",
  value,
  onChangeCode,
  required = false,
}) => {
  const [inputText, setInputText] = useState(value);
  const [suggestions, setSuggestions] = useState<StationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);
  const listboxId = useId();

  useEffect(() => {
    setInputText(value);
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = inputText.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setOpen(false);
      setIsSearching(false);
      return;
    }

    // Skip popup if input already matches exact uppercase code we just selected
    if (trimmed.toUpperCase() === value && /^[A-Z0-9]{2,6}$/.test(trimmed)) {
      return;
    }

    const seq = ++seqRef.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/stations/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        if (seq !== seqRef.current || controller.signal.aborted) return;
        if (json.success && Array.isArray(json.data)) {
          setSuggestions(json.data.slice(0, 8));
          setActiveIndex(-1);
          setOpen(json.data.length > 0);
        }
      } catch {
        if (!controller.signal.aborted && seq === seqRef.current) {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted && seq === seqRef.current) {
          setIsSearching(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputText, value]);

  const handleSelect = (station: StationSearchResult) => {
    setInputText(station.code);
    onChangeCode(station.code);
    setOpen(false);
    setSuggestions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <GlassInput
        label={label}
        placeholder={placeholder}
        value={inputText}
        required={required}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        onKeyDown={handleKeyDown}
        onChange={(e) => {
          const next = e.target.value;
          setInputText(next);
          onChangeCode(next.trim().toUpperCase());
        }}
        onClear={() => {
          setInputText("");
          onChangeCode("");
          setSuggestions([]);
          setOpen(false);
        }}
        icon={
          isSearching ? (
            <Loader2 className="w-4 h-4 text-coral animate-spin" />
          ) : (
            <Building2 className="w-4 h-4 text-coral" />
          )
        }
      />

      {open && suggestions.length > 0 && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-50 glass-panel-elevated rounded-xl p-1.5 border border-[var(--border-glass)] shadow-xl max-h-64 overflow-y-auto"
        >
          {suggestions.map((stn, idx) => (
            <button
              key={stn.code}
              type="button"
              role="option"
              aria-selected={idx === activeIndex}
              onClick={() => handleSelect(stn)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                idx === activeIndex
                  ? "bg-coral/15 text-coral"
                  : "hover:bg-coral/10 text-[var(--text-primary)]"
              }`}
            >
              <div className="min-w-0">
                <span className="font-bold truncate block">{stn.name}</span>
                {stn.state && (
                  <span className="text-[10px] text-[var(--text-muted)]">
                    {stn.state} {stn.zone ? `• ${stn.zone}` : ""}
                  </span>
                )}
              </div>
              <span className="font-mono font-extrabold text-coral bg-coral/10 px-2 py-0.5 rounded shrink-0">
                {stn.code}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
