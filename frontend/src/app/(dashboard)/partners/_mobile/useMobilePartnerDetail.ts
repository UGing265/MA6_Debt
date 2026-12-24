"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDebtPartnerById } from "@/features/debt/api/debtPartners";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { getHistoryByPartner, subscribeToHistoryRefresh } from "@/features/history/api/history";
import type { HistoryDto } from "@/features/history/types/history";
import { getUserPreferences, updateDefaultPartner } from "@/features/user/api/userApi";

const PAGE_SIZE = 20;

/** Default partner id: API first, localStorage fallback; toggling mirrors the desktop page. */
export function useDefaultPartner() {
  const [defaultPartnerId, setDefaultPartnerId] = useState("");

  useEffect(() => {
    let alive = true;
    getUserPreferences().then(
      (prefs) => alive && setDefaultPartnerId(prefs.defaultPartnerId || ""),
      () => alive && setDefaultPartnerId(localStorage.getItem("defaultPartnerId") || "")
    );
    return () => {
      alive = false;
    };
  }, []);

  const setDefault = useCallback(async (partnerId: string | null) => {
    setDefaultPartnerId(partnerId ?? "");
    if (partnerId) localStorage.setItem("defaultPartnerId", partnerId);
    else localStorage.removeItem("defaultPartnerId");
    try {
      await updateDefaultPartner(partnerId);
    } catch {
      // keep local state, same as desktop
    }
  }, []);

  return { defaultPartnerId, setDefault };
}

export function useMobilePartnerDetail(partnerId: string) {
  const { partners, isLoading, error, refetch } = useDebtPartners();
  const { defaultPartnerId, setDefault } = useDefaultPartner();
  const [fallback, setFallback] = useState<DebtPartner | null>(null);
  const [fallbackDone, setFallbackDone] = useState(false);

  const listed = partners.find((p) => p.id === partnerId) ?? null;
  const partner = listed ?? (fallback?.id === partnerId ? fallback : null);

  useEffect(() => {
    if (isLoading || error || listed) return;
    let alive = true;
    getDebtPartnerById(partnerId).then(
      (p) => alive && (setFallback(p), setFallbackDone(true)),
      () => alive && setFallbackDone(true)
    );
    return () => {
      alive = false;
    };
  }, [isLoading, error, listed, partnerId]);

  const [items, setItems] = useState<HistoryDto[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const [tick, setTick] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => subscribeToHistoryRefresh(() => {
    setTick((n) => n + 1);
    void refetch();
  }), [refetch]);

  const balance = partner?.balance;
  useEffect(() => {
    const id = ++requestRef.current;
    getHistoryByPartner({ partnerId, page: 1, pageSize: PAGE_SIZE }).then(
      (res) => {
        if (id !== requestRef.current) return;
        setItems(res.items);
        setPage(1);
        setHasMore(res.hasNextPage);
        setHistoryError(false);
        setHistoryLoading(false);
      },
      () => {
        if (id !== requestRef.current) return;
        setHistoryError(true);
        setHistoryLoading(false);
      }
    );
  }, [partnerId, tick, balance]);

  const loadMore = useCallback(async () => {
    const id = requestRef.current;
    try {
      const res = await getHistoryByPartner({ partnerId, page: page + 1, pageSize: PAGE_SIZE });
      if (id !== requestRef.current) return;
      setItems((prev) => [...prev, ...res.items]);
      setPage(page + 1);
      setHasMore(res.hasNextPage);
    } catch {
      setHistoryError(true);
    }
  }, [partnerId, page]);

  return {
    partner,
    loading: isLoading || (!partner && !error && !fallbackDone),
    error,
    refetch,
    isDefault: defaultPartnerId === partnerId,
    setDefault,
    items,
    hasMore,
    historyLoading,
    historyError,
    loadMore,
  };
}
