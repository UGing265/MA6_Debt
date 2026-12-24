"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getHistory, subscribeToHistoryRefresh } from "@/features/history/api/history";
import type { HistoryDto } from "@/features/history/types/history";
import { getHistoryKindTag, type HistoryKindTag } from "@/features/history/utils/historyKind";
import { getMobileHistoryKind, type MobileHistoryKind } from "@/features/history/utils/mobileHistoryKind";

export type MobileHistoryFilter = "all" | MobileHistoryKind | Exclude<HistoryKindTag, "repay">;
export type MobileHistorySort = "newest" | "oldest";

const PAGE_SIZE = 20;
const MIN_VISIBLE = 10;
const MAX_AUTO_PAGES = 5;
const SEARCH_DEBOUNCE_MS = 300;

const matches = (item: HistoryDto, filter: MobileHistoryFilter) => {
  if (filter === "all") return true;
  if (filter === "bill" || filter === "consume" || filter === "salary") return getHistoryKindTag(item) === filter;
  return getMobileHistoryKind(item) === filter;
};

const time = (item: HistoryDto) => new Date(item.transactionDate ?? item.createdAt).getTime();

interface ListState {
  items: HistoryDto[];
  page: number;
  total: number;
  hasNext: boolean;
  loading: boolean;
  error: boolean;
}

/** Accumulates server pages; kind/tag chips filter the loaded rows (auto-loading more when few match). */
export function useMobileHistoryList(query: string, walletId: string) {
  const [filter, setFilterState] = useState<MobileHistoryFilter>("all");
  const [sort, setSort] = useState<MobileHistorySort>("newest");
  const [search, setSearch] = useState(query);
  const [state, setState] = useState<ListState>({ items: [], page: 0, total: 0, hasNext: false, loading: true, error: false });
  const request = useRef(0);
  const autoPages = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const fetchPage = useCallback(
    async (page: number) => {
      const id = ++request.current;
      setState((s) => ({ ...s, loading: true, error: false }));
      try {
        const result = await getHistory({ search, walletId: walletId || null, page, pageSize: PAGE_SIZE });
        if (id !== request.current) return;
        setState((s) => {
          const seen = new Set(page === 1 ? [] : s.items.map((i) => i.id));
          const added = (result.items ?? []).filter((i) => !seen.has(i.id));
          return {
            items: page === 1 ? added : [...s.items, ...added],
            page,
            total: result.totalCount ?? 0,
            hasNext: Boolean(result.hasNextPage),
            loading: false,
            error: false,
          };
        });
      } catch {
        if (id === request.current) setState((s) => ({ ...s, loading: false, error: true }));
      }
    },
    [search, walletId]
  );

  const reload = useCallback(() => {
    autoPages.current = 0;
    void fetchPage(1);
  }, [fetchPage]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch trigger, state is set from the request
    reload();
    return subscribeToHistoryRefresh(reload);
  }, [reload]);

  const setFilter = useCallback((next: MobileHistoryFilter) => {
    autoPages.current = 0;
    setFilterState(next);
  }, []);

  const visible = useMemo(() => {
    const rows = state.items.filter((item) => matches(item, filter));
    return rows.sort((a, b) => (sort === "newest" ? time(b) - time(a) : time(a) - time(b)));
  }, [state.items, filter, sort]);

  const loadMore = useCallback(() => void fetchPage(state.page + 1), [fetchPage, state.page]);

  // Q10: a chip filter over paged data can leave the screen nearly empty, so keep loading (capped).
  const { loading, hasNext, error } = state;
  useEffect(() => {
    if (filter === "all" || loading || error || !hasNext) return;
    if (visible.length >= MIN_VISIBLE || autoPages.current >= MAX_AUTO_PAGES) return;
    autoPages.current += 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch trigger
    loadMore();
  }, [filter, loading, error, hasNext, visible.length, loadMore]);

  return { filter, setFilter, sort, setSort, visible, state, loadMore, reload };
}
