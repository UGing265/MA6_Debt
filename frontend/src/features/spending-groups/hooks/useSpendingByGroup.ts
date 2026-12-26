"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { subscribeToHistoryRefresh } from "@/features/history/api/history";
import { useLanguage } from "@/context/LanguageContext";
import { getSpendingByGroup } from "../api/spendingGroups";
import type { SpendingByGroup } from "../types/spendingGroups";

/** Spending of one YYYY-MM month by group. Reloads when history changes. */
export function useSpendingByGroup(month: string) {
  const { t } = useLanguage();
  const [data, setData] = useState<SpendingByGroup | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const failedText = t.spendingGroups.stats.loadFailed;

  const refetch = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const next = await getSpendingByGroup(month);
      if (id === requestId.current) setData(next);
    } catch (err: unknown) {
      if (id === requestId.current) setError(parseErrorResponse(err).general || failedText);
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [month, failedText]);

  useEffect(() => {
    void refetch();
    const unsubscribe = subscribeToHistoryRefresh(() => void refetch());
    return unsubscribe;
  }, [refetch]);

  return { data, isLoading, error, refetch };
}
