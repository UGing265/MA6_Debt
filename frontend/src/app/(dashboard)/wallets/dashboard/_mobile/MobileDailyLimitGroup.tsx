"use client";

import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import type { DailySpendingLimitDto } from "@/features/history/api/history";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { cn } from "@/lib/utils";

interface MobileDailyLimitGroupProps {
  dailyLimit: DailySpendingLimitDto | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function MobileDailyLimitGroup({ dailyLimit, isLoading, error, onRetry }: MobileDailyLimitGroupProps) {
  const { t } = useLanguage();
  const { withCurrency } = useMobileAmount();
  const m = t.mobile.home;

  if (isLoading) {
    return (
      <MobileGroup>
        <div className="animate-pulse p-4">
          <div className="h-4 w-40 rounded bg-paper-chip" />
          <div className="mt-3 h-2.5 rounded-full bg-paper-chip" />
        </div>
      </MobileGroup>
    );
  }

  if (error) {
    return (
      <MobileGroup>
        <div className="flex items-center justify-between gap-3 p-4">
          <p className="min-w-0 text-[15px] font-semibold text-support-red">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 flex-none cursor-pointer px-1 text-[15px] font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            {t.mobile.common.retry}
          </button>
        </div>
      </MobileGroup>
    );
  }

  if (!dailyLimit?.enabled || !dailyLimit.limitAmount) {
    return (
      <MobileGroup>
        <MobileListRow variant="plain" title={m.limitOff} sub={m.limitTurnOn} href="/profile" chevron />
      </MobileGroup>
    );
  }

  const { limitAmount, spentAmount } = dailyLimit;
  const over = dailyLimit.overAmount ?? 0;
  const isOver = over > 0;
  const progress = Math.min(1, spentAmount / limitAmount);

  return (
    <MobileGroup>
      <div className="p-4">
        <div className="flex justify-between gap-3 text-[15px] font-semibold">
          <span>{m.spentToday}</span>
          <span className={cn("tabular-nums", isOver && "text-support-red")}>
            {withCurrency(spentAmount)} / {withCurrency(limitAmount)}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-label={m.spentToday}
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper-chip"
        >
          <i
            className={cn(
              "block h-full origin-left rounded-full motion-safe:transition-transform motion-safe:duration-300",
              isOver ? "bg-support-red" : "bg-amber-ring"
            )}
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        <p className={cn("mt-2 text-sm font-semibold tabular-nums", isOver ? "text-support-red" : "text-pencil-gray")}>
          {isOver
            ? m.limitOver.replace("{amount}", withCurrency(over))
            : m.limitLeft.replace("{amount}", withCurrency(dailyLimit.remainingAmount ?? limitAmount - spentAmount))}
        </p>
      </div>
    </MobileGroup>
  );
}
