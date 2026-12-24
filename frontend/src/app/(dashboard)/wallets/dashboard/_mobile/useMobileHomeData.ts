"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import {
  getDailySpendingLimit,
  getHistory,
  subscribeToHistoryRefresh,
  type DailySpendingLimitDto,
} from "@/features/history/api/history";
import type { HistoryDto } from "@/features/history/types/history";

const extractError = (error: unknown, fallback: string): string => {
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const maybe = error as { general?: unknown; message?: unknown };
    if (typeof maybe.general === "string" && maybe.general.trim().length > 0) return maybe.general;
    if (typeof maybe.message === "string" && maybe.message.trim().length > 0) return maybe.message;
  }
  return fallback;
};

/** Same sources as the desktop dashboard page: partners, recent history, daily limit. */
export function useMobileHomeData() {
  const { t } = useLanguage();
  const loadError = t.mobile.common.loadError;
  const { partners, isLoading: partnersLoading, error: partnersError, refetch: refetchPartners } = useDebtPartners();

  const [recent, setRecent] = useState<HistoryDto[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentError, setRecentError] = useState<string | null>(null);
  const [dailyLimit, setDailyLimit] = useState<DailySpendingLimitDto | null>(null);
  const [limitLoading, setLimitLoading] = useState(true);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchRecent = useCallback(async () => {
    setRecentLoading(true);
    setRecentError(null);
    try {
      const result = await getHistory({ page: 1, pageSize: 5 });
      setRecent(result.items ?? []);
    } catch (error) {
      setRecentError(extractError(error, loadError));
      setRecent([]);
    } finally {
      setRecentLoading(false);
    }
  }, [loadError]);

  const fetchLimit = useCallback(async () => {
    setLimitLoading(true);
    setLimitError(null);
    try {
      setDailyLimit(await getDailySpendingLimit());
    } catch (error) {
      setLimitError(extractError(error, loadError));
      setDailyLimit(null);
    } finally {
      setLimitLoading(false);
    }
  }, [loadError]);

  useEffect(() => {
    void fetchRecent();
    void fetchLimit();
    return subscribeToHistoryRefresh(() => {
      void fetchRecent();
      void fetchLimit();
      setRefreshTrigger((prev) => prev + 1);
    });
  }, [fetchRecent, fetchLimit]);

  return {
    partners,
    isLoading: partnersLoading,
    error: partnersError,
    retry: () => void refetchPartners(),
    recent,
    recentLoading,
    recentError,
    dailyLimit,
    limitLoading,
    limitError,
    retryLimit: fetchLimit,
    refreshTrigger,
  };
}
