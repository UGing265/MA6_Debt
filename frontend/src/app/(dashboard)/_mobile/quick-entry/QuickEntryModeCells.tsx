"use client";

import { ArrowLeftRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { QuickEntryState } from "@/features/transaction/model/quickEntry";
import { cn } from "@/lib/utils";

interface DuoProps {
  options: [string, string];
  /** Index of the current option. */
  current: number;
  tones?: [string, string];
  /** Changes on every flip so the current option replays its pop animation. */
  flips: number;
}

function Duo({ options, current, tones, flips }: DuoProps) {
  return (
    <span className="flex items-center gap-1.5">
      {options.map((label, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i === 1 && <ArrowLeftRight className="size-3.5 text-ink-black/30" aria-hidden />}
          <i
            key={i === current ? flips : 0}
            className={cn(
              "text-[15px] font-semibold whitespace-nowrap not-italic text-ink-black/30",
              i === current && ["font-bold", tones?.[i] ?? "text-ink-black", flips > 0 && "motion-safe:animate-mobile-pop"]
            )}
          >
            {label}
          </i>
        </span>
      ))}
    </span>
  );
}

interface QuickEntryModeCellsProps {
  state: QuickEntryState;
  flips: number;
  onFlip: (cell: "money" | "debt") => void;
}

const cell =
  "flex h-12 cursor-pointer items-center justify-center rounded-xl text-base font-bold transition-transform active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink [@media(max-height:780px)]:h-[42px]";

export function QuickEntryModeCells({ state, flips, onFlip }: QuickEntryModeCellsProps) {
  const { t } = useLanguage();
  const q = t.mobile.quick;
  const isDebt = state.mode === "debt";
  return (
    <div className="grid grid-cols-2 rounded-2xl bg-paper-chip p-1">
      <button
        type="button"
        aria-pressed={!isDebt}
        aria-label={q.spendOrIncomeAria}
        onClick={() => onFlip("money")}
        className={cn(cell, isDebt ? "text-pencil-gray" : "bg-white shadow-sm")}
      >
        {isDebt ? (
          q.spendOrIncome
        ) : (
          <Duo
            options={[q.spend, q.income]}
            current={state.mode === "out" ? 0 : 1}
            tones={["text-support-red", "text-money-green"]}
            flips={flips}
          />
        )}
      </button>
      <button
        type="button"
        aria-pressed={isDebt}
        aria-label={q.debt}
        onClick={() => onFlip("debt")}
        className={cn(cell, isDebt ? "bg-white shadow-sm" : "text-pencil-gray")}
      >
        {isDebt ? (
          <Duo options={[q.iPaid, q.theyPaid]} current={state.iPaid ? 0 : 1} flips={flips} />
        ) : (
          q.debt
        )}
      </button>
    </div>
  );
}
