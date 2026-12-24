"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { Keypad } from "@/components/mobile/Keypad";
import { useLanguage } from "@/context/LanguageContext";
import {
  SPENDING_RANGE_LABEL_KEY,
  SPENDING_RANGE_MAX,
  SPENDING_RANGE_PRESETS,
  parseSpendingRange,
  type SpendingRangePeriod,
} from "@/features/history/utils/spendingRange";
import { cn } from "@/lib/utils";

const MAX_DIGITS = 3;

interface MobileSpendingRangePickerProps {
  period: SpendingRangePeriod;
  value: number;
  onChange: (count: number) => void;
}

/**
 * Header pill ("7 ngày") that opens a sheet: tap a preset, or type a count on the app keypad
 * so the phone keyboard never shows up.
 */
export function MobileSpendingRangePicker({ period, value, onChange }: MobileSpendingRangePickerProps) {
  const { t } = useLanguage();
  const s = t.wallets.page.stats;
  const presets = SPENDING_RANGE_PRESETS[period];
  const max = SPENDING_RANGE_MAX[period];
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const parsed = parseSpendingRange(draft, period);
  const unitLabel = (count: number) => s[SPENDING_RANGE_LABEL_KEY[period]].replace("{count}", String(count));
  const hint = s.spendingRangeHint.replace("{max}", String(max));

  const apply = (count: number) => {
    onChange(count);
    setOpen(false);
  };

  const onKey = (key: string) => {
    if (key === "del") {
      setDraft((d) => d.slice(0, -1));
      return;
    }
    // Drop leading zeros and keep the count short; the max check happens in parseSpendingRange.
    setDraft((d) => (d + key).replace(/^0+/, "").slice(0, MAX_DIGITS));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDraft("");
          setOpen(true);
        }}
        className="flex min-h-9 cursor-pointer items-center gap-1 rounded-full bg-white px-3.5 text-[15px] font-bold text-ink-black active:bg-note-yellow-soft focus-visible:outline-2 focus-visible:outline-amber-ink"
      >
        {unitLabel(value)}
        <ChevronDown className="size-4 text-amber-ink" aria-hidden />
      </button>

      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title={s.spendingAnalysisTitle}
        tall
        // 75% of the screen: shorter than quick entry, it only holds presets, one number and the keypad.
        className="h-[75dvh]"
        footer={
          <div className="pb-3">
            <Keypad onKey={onKey} deleteLabel={t.mobile.common.deleteDigit} />
            <div className="px-4 pt-2">
              <button
                type="button"
                disabled={parsed === null}
                onClick={() => parsed !== null && apply(parsed)}
                className="h-14 w-full cursor-pointer rounded-[18px] bg-note-yellow text-lg font-bold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-ink"
              >
                {s.spendingRangeApply}
              </button>
            </div>
          </div>
        }
      >
        <div className="flex min-h-full flex-col">
        <div className="grid grid-cols-3 gap-2">
          {presets.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => apply(n)}
              className={cn(
                "h-12 cursor-pointer rounded-2xl text-base font-bold focus-visible:outline-2 focus-visible:outline-amber-ink",
                n === value ? "bg-ink-black text-white" : "bg-white text-ink-black active:bg-note-yellow-soft"
              )}
            >
              {unitLabel(n)}
            </button>
          ))}
        </div>
        {/* The typed number sits in the middle of the free room above the keypad. */}
        <div className="flex flex-1 flex-col justify-center py-4">
        <p className="text-center text-sm font-semibold text-ink-black/55">{s.spendingRangeCustom}</p>
        <p
          aria-live="polite"
          className={cn(
            "py-2 text-center text-[44px] leading-none font-bold tabular-nums",
            draft ? "text-ink-black" : "text-ink-black/30"
          )}
        >
          {draft ? unitLabel(Number(draft)) : unitLabel(value)}
        </p>
        <p
          className={cn(
            "text-center text-sm font-semibold",
            draft && parsed === null ? "text-support-red" : "text-ink-black/45"
          )}
        >
          {hint}
        </p>
        </div>
        </div>
      </BottomSheet>
    </>
  );
}
