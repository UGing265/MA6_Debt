"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminUsers } from "../api/adminApi";
import type { AdminUserStatusFilter, AdminUsersResponse } from "../types/admin";
import { adminErrorMessage } from "../utils/adminError";

const POLL_INTERVAL_MS = 15_000;

type LoadMode = "initial" | "silent";

export function useAdminUsers(search: string, status: AdminUserStatusFilter) {
  const { t } = useLanguage();
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const loadFailedMessage = t.admin.users.loadFailed;

  const fetchUsers = useCallback(
    async (mode: LoadMode) => {
      const requestId = ++requestIdRef.current;
      if (mode === "initial") {
        setIsLoading(true);
        setError(null);
      }

      try {
        const result = await getAdminUsers({
          search: search.trim(),
          status: status === "all" ? undefined : status,
        });
        if (requestId !== requestIdRef.current) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        if (mode === "initial") setError(adminErrorMessage(err, loadFailedMessage));
      } finally {
        if (requestId === requestIdRef.current) setIsLoading(false);
      }
    },
    [search, status, loadFailedMessage],
  );

  useEffect(() => {
    void fetchUsers("initial");
  }, [fetchUsers]);

  useEffect(() => {
    let intervalId: number | null = null;
    const stop = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };
    const start = () => {
      if (intervalId === null) {
        intervalId = window.setInterval(() => void fetchUsers("silent"), POLL_INTERVAL_MS);
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchUsers("silent");
        start();
      } else {
        stop();
      }
    };

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchUsers]);

  return {
    data,
    isLoading,
    error,
    retry: () => fetchUsers("initial"),
    refresh: () => fetchUsers("silent"),
  };
}
