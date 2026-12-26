"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { useLanguage } from "@/context/LanguageContext";
import { getSpendingGroups } from "../api/spendingGroups";
import type { BigGroup, SpendingGroup, SpendingGroupsData } from "../types/spendingGroups";

const listeners = new Set<() => void>();

/** Call after any create or edit of a group so every open picker reloads. */
export const triggerSpendingGroupsRefresh = () => listeners.forEach((listener) => listener());

export function useSpendingGroups() {
  const { t } = useLanguage();
  const [data, setData] = useState<SpendingGroupsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const failedText = t.spendingGroups.loadFailed;

  const refetch = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const next = await getSpendingGroups();
      if (id === requestId.current) setData(next);
    } catch (err: unknown) {
      if (id === requestId.current) setError(parseErrorResponse(err).general || failedText);
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [failedText]);

  useEffect(() => {
    void refetch();
    listeners.add(refetch);
    return () => {
      listeners.delete(refetch);
      requestId.current++;
    };
  }, [refetch]);

  return { data, isLoading, error, refetch };
}

export const findGroup = (
  data: SpendingGroupsData | null,
  id: string | null | undefined
): { group: SpendingGroup; big: BigGroup } | null => {
  if (!data || !id) return null;
  for (const big of data.bigGroups) {
    const group = big.groups.find((g) => g.id === id);
    if (group) return { group, big };
  }
  return null;
};

/** Up to 4 active suggested groups, in the order the server sent them. */
export const suggestedGroups = (data: SpendingGroupsData | null) =>
  (data?.suggestedGroupIds ?? [])
    .map((id) => findGroup(data, id))
    .filter((hit): hit is { group: SpendingGroup; big: BigGroup } => hit !== null && !hit.group.isArchived && !hit.big.isArchived)
    .slice(0, 4);
