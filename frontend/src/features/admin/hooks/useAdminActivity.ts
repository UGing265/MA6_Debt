"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminActivity } from "../api/adminApi";
import type { AdminActivityItem, AdminActivityTypeFilter } from "../types/admin";
import { adminErrorMessage } from "../utils/adminError";

const PAGE_SIZE = 20;

export function useAdminActivity(params: {
  search: string;
  type: AdminActivityTypeFilter;
  userId: string | null;
}) {
  const { search, type, userId } = params;
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminActivityItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const loadFailedMessage = t.admin.activity.loadFailed;
  const loadMoreFailedMessage = t.admin.activity.loadMoreFailed;

  const fetchFirst = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    loadingMoreRef.current = false;
    setIsLoading(true);
    setIsLoadingMore(false);
    setError(null);
    setLoadMoreError(null);

    try {
      const result = await getAdminActivity({
        search: search.trim(),
        type: type === "all" ? undefined : type,
        userId,
        take: PAGE_SIZE,
      });
      if (requestId !== requestIdRef.current) return;
      setItems(result.items);
      setHasMore(result.hasMore && result.items.length > 0);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setItems([]);
      setHasMore(false);
      setError(adminErrorMessage(err, loadFailedMessage));
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, [search, type, userId, loadFailedMessage]);

  useEffect(() => {
    void fetchFirst();
  }, [fetchFirst]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore || items.length === 0) return;
    const requestId = requestIdRef.current;
    const before = items[items.length - 1].createdAt;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await getAdminActivity({
        search: search.trim(),
        type: type === "all" ? undefined : type,
        userId,
        before,
        take: PAGE_SIZE,
      });
      if (requestId !== requestIdRef.current) return;
      const seen = new Set(items.map((item) => item.id));
      const fresh = result.items.filter((item) => !seen.has(item.id));
      setItems((prev) => [...prev, ...fresh]);
      setHasMore(result.hasMore && fresh.length > 0);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setLoadMoreError(adminErrorMessage(err, loadMoreFailedMessage));
    } finally {
      loadingMoreRef.current = false;
      if (requestId === requestIdRef.current) setIsLoadingMore(false);
    }
  }, [hasMore, items, search, type, userId, loadMoreFailedMessage]);

  return {
    items,
    hasMore,
    isLoading,
    isLoadingMore,
    error,
    loadMoreError,
    retry: fetchFirst,
    loadMore,
  };
}
