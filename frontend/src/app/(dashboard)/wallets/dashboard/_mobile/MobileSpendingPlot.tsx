"use client";

import type { SpendingStatsDto } from "@/features/history/api/history";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { cn } from "@/lib/utils";
import { axisLabel, detailLabel, shortAmount, type SpendingPeriod } from "./spendingChartLabels";

const BAR_AREA = 120;
const LABEL_ROOM = 20;

/** Over-limit bars are red like desktop; the tapped bar is the stronger shade. */
const barTone = (over: boolean, active: boolean): string => {
  if (over) return active ? "bg-support-red" : "bg-red-300";
  return active ? "bg-amber-ring" : "bg-[#F3DFA2]";
};

interface MobileSpendingPlotProps {
  data: SpendingStatsDto[];
  period: SpendingPeriod;
  /** Daily limit line; only passed for the day period. */
  limitAmount: number | null;
  selected: number;
  onSelect: (index: number) => void;
}

/** Bar + trend chart with an amount axis; tapping a bar shows its date and amount, like the desktop tooltip. */
export function MobileSpendingPlot({ data, period, limitAmount, selected, onSelect }: MobileSpendingPlotProps) {
  const { t, dateLocale } = useLanguage();
  const { masked, withCurrency } = useMobileAmount();
  const s = t.wallets.page.stats;
  const max = Math.max(1, ...data.map((d) => d.amount), limitAmount ?? 0);
  const ticks = [max, max / 2, 0];
  const barHeight = (amount: number) => Math.max(4, (amount / max) * BAR_AREA);
  const isOver = (amount: number) => limitAmount !== null && amount > limitAmount;
  const current = data[selected] ?? data[data.length - 1];

  return (
    <div className="px-3 pt-3.5 pb-3 text-[13px] font-semibold text-pencil-gray">
      {/* Detail of the tapped bar (desktop shows this in a hover tooltip). */}
      <div aria-live="polite" className="mb-3 rounded-2xl bg-note-yellow-soft px-3.5 py-2.5">
        <p className="text-xs">{detailLabel(current.label, period, dateLocale)}</p>
        <p className="mt-0.5 flex items-baseline justify-between gap-2">
          <span>{s.spendingSpentAmount}</span>
          <span className={cn("text-lg font-bold tabular-nums text-ink-black", isOver(current.amount) && "text-support-red")}>
            {withCurrency(current.amount)}
          </span>
        </p>
        {limitAmount !== null && (
          <p className="mt-0.5 text-xs text-support-red">{s.spendingLimitLabel.replace("{amount}", withCurrency(limitAmount))}</p>
        )}
      </div>

      <div className="flex">
        {/* Amount axis */}
        <div
          aria-hidden
          className="relative w-10 flex-none text-right text-[11px] tabular-nums"
          style={{ height: BAR_AREA + LABEL_ROOM }}
        >
          {!masked &&
            ticks.map((tick) => (
              <span key={tick} className="absolute right-1.5 translate-y-1/2 leading-none" style={{ bottom: (tick / max) * BAR_AREA }}>
                {shortAmount(tick)}
              </span>
            ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="relative flex items-end" style={{ height: BAR_AREA + LABEL_ROOM }}>
            {ticks.map((tick) => (
              <i
                key={tick}
                aria-hidden
                className="absolute inset-x-0 border-t border-dashed border-amber-200/70"
                style={{ bottom: (tick / max) * BAR_AREA }}
              />
            ))}
            {limitAmount !== null && (
              <i
                aria-hidden
                className="absolute inset-x-0 border-t-2 border-dashed border-support-red"
                style={{ bottom: (limitAmount / max) * BAR_AREA }}
              />
            )}
            {data.length > 1 && (
              <svg
                aria-hidden
                className="pointer-events-none absolute inset-0 size-full"
                viewBox={`0 0 ${data.length * 100} ${BAR_AREA + LABEL_ROOM}`}
                preserveAspectRatio="none"
              >
                <polyline
                  fill="none"
                  stroke="#d97706"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                  points={data.map((d, i) => `${i * 100 + 50},${BAR_AREA + LABEL_ROOM - barHeight(d.amount)}`).join(" ")}
                />
              </svg>
            )}
            {data.map((d, i) => {
              const active = i === selected;
              const over = isOver(d.amount);
              return (
                <button
                  key={d.label}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${axisLabel(d.label, period, dateLocale, t.mobile.home.today)}: ${withCurrency(d.amount)}`}
                  onClick={() => onSelect(i)}
                  className="relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end focus-visible:outline-2 focus-visible:outline-amber-ink"
                >
                  <i
                    className={cn("block w-[22px] rounded-t-[7px] transition-colors", barTone(over, active))}
                    style={{ height: barHeight(d.amount) }}
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex text-center">
            {data.map((d, i) => (
              <span key={d.label} className={cn("flex-1 truncate", i === selected && "font-bold text-ink-black")}>
                {axisLabel(d.label, period, dateLocale, t.mobile.home.today)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs">
        <i aria-hidden className="h-0.5 w-4 bg-[#d97706]" />
        {s.spendingTrend}
      </p>
    </div>
  );
}
