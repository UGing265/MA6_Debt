"use client";

import React from "react";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import { getDailySpendingLimit, getHistory, subscribeToHistoryRefresh } from "@/features/history/api/history";
import type { DailySpendingLimitDto } from "@/features/history/api/history";
import { HistoryDto } from "@/features/history/types/history";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useLanguage } from "@/context/LanguageContext";
import {
  PeriodSummaryCard,
  SpendingChart,
  DailyLimitCard,
  DebtsPanel,
  RecentHistoryPanel,
} from "./components";
import { PageHeader } from "@/components/ui/page-header";
import { ResponsiveSwitch } from "@/components/mobile/ResponsiveSwitch";
import { MobileHomeScreen } from "./_mobile/MobileHomeScreen";

const extractHistoryError = (error: unknown): string => {
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const maybeError = error as { general?: unknown; message?: unknown };
    if (typeof maybeError.general === "string" && maybeError.general.trim().length > 0) {
      return maybeError.general;
    }
    if (typeof maybeError.message === "string" && maybeError.message.trim().length > 0) {
      return maybeError.message;
    }
  }
  return "Failed to load recent history";
};

function WalletDashboardDesktopPage() {
  const { t } = useLanguage();
  const { partners, isLoading: partnersLoading, error: partnersError } = useDebtPartners();

  const [recentHistory, setRecentHistory] = React.useState<HistoryDto[]>([]);
  const [recentHistoryLoading, setRecentHistoryLoading] = React.useState<boolean>(true);
  const [recentHistoryError, setRecentHistoryError] = React.useState<string | null>(null);
  const [dailyLimit, setDailyLimit] = React.useState<DailySpendingLimitDto | null>(null);
  const [dailyLimitLoading, setDailyLimitLoading] = React.useState<boolean>(true);
  const [dailyLimitError, setDailyLimitError] = React.useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = React.useState<number>(0);

  const fetchRecentHistory = React.useCallback(async () => {
    setRecentHistoryLoading(true);
    setRecentHistoryError(null);
    try {
      const result = await getHistory({ page: 1, pageSize: 5 });
      setRecentHistory(result.items ?? []);
    } catch (error) {
      setRecentHistoryError(extractHistoryError(error));
      setRecentHistory([]);
    } finally {
      setRecentHistoryLoading(false);
    }
  }, []);

  const fetchDailyLimit = React.useCallback(async () => {
    setDailyLimitLoading(true);
    setDailyLimitError(null);
    try {
      setDailyLimit(await getDailySpendingLimit());
    } catch (error) {
      setDailyLimitError(extractHistoryError(error));
      setDailyLimit(null);
    } finally {
      setDailyLimitLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchRecentHistory();
    void fetchDailyLimit();
    const unsubscribe = subscribeToHistoryRefresh(() => {
      void fetchRecentHistory();
      void fetchDailyLimit();
      setRefreshTrigger((prev) => prev + 1);
    });
    return unsubscribe;
  }, [fetchDailyLimit, fetchRecentHistory]);

  const isLoading = partnersLoading;
  const error = partnersError;

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="wallet-dashboard-summary">
        <PageHeader title={t.dashboard.page.title} description={t.dashboard.page.description} />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <Card key={item} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 w-24 bg-gray-200 rounded" />
              </CardHeader>
              <CardContent>
                <div className="h-8 w-32 bg-gray-200 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-4 border border-red-200 bg-red-50 text-red-700 rounded-lg">
        {typeof error === "string" ? error : t.dashboard.page.dashboardError}
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="wallet-dashboard-summary">
      <PageHeader title={t.dashboard.page.title} description={t.dashboard.page.description} className="mb-2 pb-3" />

      <PeriodSummaryCard refreshTrigger={refreshTrigger} />

      <DailyLimitCard dailyLimit={dailyLimit} isLoading={dailyLimitLoading} error={dailyLimitError} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <SpendingChart refreshTrigger={refreshTrigger} dailyLimit={dailyLimit} />
        <DebtsPanel partners={partners} />
      </div>

      <RecentHistoryPanel history={recentHistory} isLoading={recentHistoryLoading} error={recentHistoryError} />
    </div>
  );
}

export default function WalletDashboardPage() {
  return <ResponsiveSwitch mobile={<MobileHomeScreen />} desktop={<WalletDashboardDesktopPage />} />;
}
