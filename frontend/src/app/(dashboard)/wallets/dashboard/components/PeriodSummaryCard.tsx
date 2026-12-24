"use client";

import React from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Scale } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/context/LanguageContext";
import { usePeriodSummary } from "@/features/history/hooks/usePeriodSummary";
import { periodTitle, type SummaryPeriod } from "@/features/history/utils/periodSummary";
import { cn, formatVnd } from "@/lib/utils";

const PERIODS: SummaryPeriod[] = ["month", "quarter", "year"];

const navButton =
  "grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-gray-200 bg-white hover:border-gray-300 disabled:cursor-default disabled:opacity-30";

/** Desktop "Income & spending": totals for a month, quarter or year; the current period counts up to today. */
export const PeriodSummaryCard: React.FC<{ refreshTrigger?: number }> = ({ refreshTrigger = 0 }) => {
  const { t, dateLocale } = useLanguage();
  const s = t.wallets.page.stats.summary;
  const summary = usePeriodSummary(refreshTrigger);
  const { current } = summary;

  let content;
  if (summary.isLoading) {
    content = <div className="h-28 animate-pulse rounded-xl bg-gray-50" />;
  } else if (summary.error || !current) {
    content = (
      <div className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-red-200 bg-red-50/50">
        <p className="text-sm font-semibold text-red-600">{t.wallets.page.stats.spendingFailedToLoad}</p>
        <button type="button" onClick={summary.retry} className="text-xs text-red-500 underline hover:text-red-700">
          {t.wallets.page.stats.spendingRetry}
        </button>
      </div>
    );
  } else {
    const net = current.income - current.expense;
    content = (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-red-100 bg-red-50/60 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-red-600">
            <ArrowUpRight className="h-4 w-4" aria-hidden />
            {s.spent}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink-black">{formatVnd(current.expense)}</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <ArrowDownLeft className="h-4 w-4" aria-hidden />
            {s.received}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink-black">{formatVnd(current.income)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-pencil-gray">
            <Scale className="h-4 w-4" aria-hidden />
            {s.net}
          </p>
          <p className={cn("mt-1 text-2xl font-bold tabular-nums", net < 0 ? "text-red-600" : "text-emerald-700")}>
            {net > 0 ? "+" : ""}
            {formatVnd(net)}
          </p>
        </div>
      </div>
    );
  }

  const today = new Date().toLocaleDateString(dateLocale, { day: "numeric", month: "numeric" });

  return (
    <Card data-testid="period-summary">
      <CardHeader className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-2xl font-bold text-ink-black">{s.title}</CardTitle>
          <p className="text-sm text-pencil-gray">{s.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 bg-gray-100 p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => summary.setPeriod(p)}
                className={cn(
                  "cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all",
                  summary.period === p ? "bg-white text-[#D97706] shadow-sm" : "text-pencil-gray hover:text-ink-black"
                )}
              >
                {s[p]}
              </button>
            ))}
          </div>
          <button type="button" aria-label={s.older} disabled={!summary.canOlder} onClick={summary.older} className={navButton}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <div className="min-w-32 text-center" aria-live="polite">
            <p className="text-sm font-bold text-ink-black">
              {current
                ? periodTitle(current, summary.period, { month: s.monthTitle, quarter: s.quarterTitle, year: s.yearTitle })
                : "…"}
            </p>
            {current?.isCurrent && <p className="text-xs text-pencil-gray">{s.soFar.replace("{date}", today)}</p>}
          </div>
          <button type="button" aria-label={s.newer} disabled={!summary.canNewer} onClick={summary.newer} className={navButton}>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
};
