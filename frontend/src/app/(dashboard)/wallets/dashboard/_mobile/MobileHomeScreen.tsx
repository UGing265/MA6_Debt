"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { MobileEmptyText, MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { useLanguage } from "@/context/LanguageContext";
import { MobileHistoryRow } from "@/features/history/components/mobile/MobileHistoryRow";
import { MobileDailyLimitGroup } from "./MobileDailyLimitGroup";
import { MobileHomeDebts } from "./MobileHomeDebts";
import { MobilePeriodSummary } from "./MobilePeriodSummary";
import { MobileSpendingChart } from "./MobileSpendingChart";
import { useMobileHomeData } from "./useMobileHomeData";

function HomeSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="mb-3 h-[188px] rounded-3xl bg-paper-chip" />
      <div className="mb-2 h-[84px] rounded-[20px] bg-paper-chip/60" />
      <div className="mt-4 h-[200px] rounded-[20px] bg-paper-chip/60" />
    </div>
  );
}

export function MobileHomeScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const title = t.mobile.shell.home;
  useMobileHeader(useMemo(() => ({ title }), [title]));
  const data = useMobileHomeData();

  if (data.isLoading) return <HomeSkeleton />;

  if (data.error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 rounded-[20px] bg-white px-5 py-8 text-center">
        <p className="font-semibold text-support-red">
          {typeof data.error === "string" ? data.error : t.mobile.common.loadError}
        </p>
        <button
          type="button"
          onClick={data.retry}
          className="min-h-11 cursor-pointer px-3 text-[15px] font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.retry}
        </button>
      </div>
    );
  }

  let recent;
  if (data.recentLoading) {
    recent = <div className="h-[204px] animate-pulse bg-paper-chip/40" aria-hidden />;
  } else if (data.recentError) {
    recent = <MobileEmptyText>{data.recentError}</MobileEmptyText>;
  } else if (data.recent.length === 0) {
    recent = <MobileEmptyText>{t.mobile.home.noRecent}</MobileEmptyText>;
  } else {
    recent = data.recent.map((item) => <MobileHistoryRow key={item.id} item={item} />);
  }

  return (
    <>
      <MobilePeriodSummary refreshTrigger={data.refreshTrigger} />
      <MobileDailyLimitGroup
        dailyLimit={data.dailyLimit}
        isLoading={data.limitLoading}
        error={data.limitError}
        onRetry={data.retryLimit}
      />
      <MobileSpendingChart refreshTrigger={data.refreshTrigger} dailyLimit={data.dailyLimit} />
      <MobileHomeDebts partners={data.partners} />
      <MobileSectionHeader
        title={t.mobile.home.recent}
        action={{ label: t.mobile.common.seeAll, onClick: () => router.push("/history") }}
      />
      <MobileGroup>{recent}</MobileGroup>
    </>
  );
}
