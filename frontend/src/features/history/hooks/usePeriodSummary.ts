"use client";

import { useEffect, useMemo, useState } from "react";
import { getMonthlyStats, type MonthlyStatsDto } from "@/features/history/api/history";
import { monthsToFetch, summarize, type SummaryPeriod } from "@/features/history/utils/periodSummary";

/**
 * Spent / received totals per month, quarter or year (this year and last year),
 * with a cursor to step back through older periods. Shared by desktop and mobile.
 */
export function usePeriodSummary(refreshTrigger = 0) {
  const [months, setMonths] = useState<MonthlyStatsDto[]>([]);
  const [period, setPeriodState] = useState<SummaryPeriod>("month");
  // 0 = current period, 1 = the one before, ...
  const [index, setIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(false);
      try {
        const rows = await getMonthlyStats(monthsToFetch());
        if (active) setMonths(rows);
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
  }, [refreshTrigger, retryCount]);

  const summaries = useMemo(() => summarize(months, period), [months, period]);
  const safeIndex = Math.min(index, Math.max(0, summaries.length - 1));

  return {
    period,
    setPeriod: (next: SummaryPeriod) => {
      setPeriodState(next);
      setIndex(0);
    },
    current: summaries[safeIndex] ?? null,
    canOlder: safeIndex < summaries.length - 1,
    canNewer: safeIndex > 0,
    older: () => setIndex(Math.min(safeIndex + 1, summaries.length - 1)),
    newer: () => setIndex(Math.max(safeIndex - 1, 0)),
    isLoading,
    error,
    retry: () => setRetryCount((c) => c + 1),
  };
}
