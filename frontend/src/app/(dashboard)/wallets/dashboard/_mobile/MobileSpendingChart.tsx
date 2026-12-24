"use client";

import { useEffect, useState } from "react";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileEmptyText, MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { useLanguage } from "@/context/LanguageContext";
import {
  getSpendingStats,
  type DailySpendingLimitDto,
  type SpendingStatsDto,
} from "@/features/history/api/history";
import { MobileSpendingPlot } from "./MobileSpendingPlot";
import type { SpendingPeriod as Period } from "./spendingChartLabels";

// Fixed bar counts per period (plan decision Q3).
const BAR_COUNT: Record<Period, number> = { day: 7, month: 6, quarter: 4 };

interface MobileSpendingChartProps {
  refreshTrigger: number;
  dailyLimit: DailySpendingLimitDto | null;
}

export function MobileSpendingChart({ refreshTrigger, dailyLimit }: MobileSpendingChartProps) {
  const { t } = useLanguage();
  const m = t.mobile.home;
  const [period, setPeriod] = useState<Period>("day");
  const [data, setData] = useState<SpendingStatsDto[]>([]);
  const [selected, setSelected] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(false);
      try {
        const stats = await getSpendingStats(period, BAR_COUNT[period]);
        if (active) {
          setData(stats);
          // Latest bar (today / this month) is selected first.
          setSelected(Math.max(0, stats.length - 1));
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [period, refreshTrigger, retryCount]);

  const limitAmount = dailyLimit?.enabled && dailyLimit.limitAmount ? dailyLimit.limitAmount : null;
  const showLimit = period === "day" && limitAmount !== null;
  const overCount = showLimit ? data.filter((d) => d.amount > limitAmount).length : 0;

  let body;
  if (isLoading) {
    body = <div className="h-[260px] animate-pulse bg-paper-chip/40" />;
  } else if (error) {
    body = (
      <div className="flex flex-col items-center gap-1 px-5 py-8 text-center">
        <p className="font-semibold text-support-red">{t.mobile.common.loadError}</p>
        <button
          type="button"
          onClick={() => setRetryCount((c) => c + 1)}
          className="min-h-11 cursor-pointer px-3 text-[15px] font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.retry}
        </button>
      </div>
    );
  } else if (data.length === 0) {
    body = <MobileEmptyText>{t.wallets.page.stats.spendingNoData}</MobileEmptyText>;
  } else {
    body = (
      <MobileSpendingPlot
        data={data}
        period={period}
        limitAmount={showLimit ? limitAmount : null}
        selected={selected}
        onSelect={setSelected}
      />
    );
  }

  return (
    <>
      <MobileSectionHeader title={t.wallets.page.stats.spendingAnalysisTitle} />
      <MobileChips
        variant="seg"
        label={m.spending}
        value={period}
        onChange={setPeriod}
        options={[
          { value: "day", label: m.periodDay },
          { value: "month", label: m.periodMonth },
          { value: "quarter", label: m.periodQuarter },
        ]}
      />
      {overCount > 0 && (
        <p className="px-1 pt-2.5 text-sm font-semibold text-support-red">
          {m.daysOverLimit.replace("{count}", String(overCount))}
        </p>
      )}
      <div className="mt-2.5">
        <MobileGroup>{body}</MobileGroup>
      </div>
    </>
  );
}
