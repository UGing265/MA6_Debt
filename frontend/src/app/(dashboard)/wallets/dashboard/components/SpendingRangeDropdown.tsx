"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import {
  SPENDING_RANGE_LABEL_KEY,
  SPENDING_RANGE_MAX,
  SPENDING_RANGE_PRESETS,
  parseSpendingRange,
  type SpendingRangePeriod,
} from "@/features/history/utils/spendingRange";

interface SpendingRangeDropdownProps {
  period: SpendingRangePeriod;
  value: number;
  onChange: (count: number) => void;
}

/** Desktop picker for how many days, months or quarters the spending chart shows: presets or a typed count. */
export function SpendingRangeDropdown({ period, value, onChange }: SpendingRangeDropdownProps) {
  const { t } = useLanguage();
  const s = t.wallets.page.stats;
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const max = SPENDING_RANGE_MAX[period];
  const parsed = parseSpendingRange(draft, period);
  const hint = s.spendingRangeHint.replace("{max}", String(max));
  const unitLabel = (count: number) => s[SPENDING_RANGE_LABEL_KEY[period]].replace("{count}", String(count));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const choose = (count: number) => {
    onChange(count);
    setDraft("");
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex items-center gap-1 text-xs font-semibold bg-white border border-gray-200 hover:border-gray-300 rounded-lg px-2.5 py-1.5 outline-none cursor-pointer shadow-2xs"
      >
        <span>{unitLabel(value)}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-pencil-gray transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 z-50 w-48 rounded-xl border border-gray-200 bg-white p-1 shadow-xl space-y-0.5 animate-in fade-in-50 zoom-in-95">
          {SPENDING_RANGE_PRESETS[period].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => choose(count)}
              className={cn(
                "w-full px-3 py-1.5 text-left text-xs rounded-lg cursor-pointer transition-colors",
                count === value ? "bg-note-yellow font-bold text-ink-black shadow-xs" : "text-ink-black hover:bg-amber-100/50 font-medium"
              )}
            >
              {unitLabel(count)}
            </button>
          ))}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (parsed !== null) choose(parsed);
            }}
            className="flex gap-1 border-t border-gray-100 px-1 pt-1.5 pb-0.5"
          >
            <input
              type="number"
              min={1}
              max={max}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={s.spendingRangeCustom}
              title={hint}
              aria-label={hint}
              className="h-7 min-w-0 flex-1 rounded-md border border-gray-200 px-2 text-xs outline-none focus:border-amber-ink"
            />
            <button
              type="submit"
              disabled={parsed === null}
              className="h-7 rounded-md bg-ink-black px-2.5 text-xs font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
              {s.spendingRangeApply}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
