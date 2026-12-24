"use client";

import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePeriodSummary } from "@/features/history/hooks/usePeriodSummary";
import { periodTitle, type SummaryPeriod } from "@/features/history/utils/periodSummary";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { cn } from "@/lib/utils";

const PERIODS: SummaryPeriod[] = ["month", "quarter", "year"];

const navButton =
  "grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-white/55 text-ink-black disabled:cursor-default disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-amber-ink";
const badge = "grid size-6 flex-none place-items-center rounded-full bg-white/55 text-amber-ink [&_svg]:size-3.5";

/** Home hero: spent / received for a month, quarter or year; the current period counts up to today. */
export function MobilePeriodSummary({ refreshTrigger }: { refreshTrigger: number }) {
  const { t, dateLocale } = useLanguage();
  const { withCurrency } = useMobileAmount();
  const s = t.wallets.page.stats.summary;
  const summary = usePeriodSummary(refreshTrigger);
  const { current } = summary;

  let body;
  if (summary.isLoading) {
    body = <div className="mt-4 h-[132px] animate-pulse rounded-2xl bg-white/40" />;
  } else if (summary.error || !current) {
    body = (
      <div className="mt-4 flex flex-col items-center gap-1 py-4 text-center">
        <p className="font-semibold text-support-red">{t.mobile.common.loadError}</p>
        <button
          type="button"
          onClick={summary.retry}
          className="min-h-11 cursor-pointer px-3 text-[15px] font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.retry}
        </button>
      </div>
    );
  } else {
    const net = current.income - current.expense;
    body = (
      <>
        <p className="mt-3 flex items-center gap-2 text-[15px] font-semibold">
          <span className={badge}>
            <ArrowUpRight aria-hidden />
          </span>
          {s.spent}
        </p>
        <p className="mt-1 text-4xl leading-[1.2] font-bold tabular-nums">{withCurrency(current.expense)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-black/10 pt-3.5">
          <div className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <span className={badge}>
                <ArrowDownLeft aria-hidden />
              </span>
              {s.received}
            </span>
            <b className="mt-0.5 block text-lg tabular-nums">{withCurrency(current.income)}</b>
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-semibold">{s.net}</span>
            <b className={cn("mt-0.5 block text-lg tabular-nums", net < 0 ? "text-support-red" : "text-money-green")}>
              {net > 0 ? "+" : ""}
              {withCurrency(net)}
            </b>
          </div>
        </div>
      </>
    );
  }

  const today = new Date().toLocaleDateString(dateLocale, { day: "numeric", month: "numeric" });

  return (
    <section className="mb-3 rounded-3xl bg-note-yellow p-5" aria-label={s.title}>
      <div role="group" aria-label={s.title} className="grid grid-cols-3 gap-1 rounded-2xl bg-white/45 p-1">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={summary.period === p}
            onClick={() => summary.setPeriod(p)}
            className={cn(
              "h-10 cursor-pointer rounded-xl text-[15px] font-bold focus-visible:outline-2 focus-visible:outline-amber-ink",
              summary.period === p ? "bg-white text-ink-black shadow-sm" : "text-ink-black/60"
            )}
          >
            {s[p]}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button type="button" aria-label={s.older} disabled={!summary.canOlder} onClick={summary.older} className={navButton}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 text-center" aria-live="polite">
          <p className="text-[17px] font-bold">
            {current
              ? periodTitle(current, summary.period, { month: s.monthTitle, quarter: s.quarterTitle, year: s.yearTitle })
              : "…"}
          </p>
          {current?.isCurrent && (
            <p className="text-[13px] font-semibold text-ink-black/60">{s.soFar.replace("{date}", today)}</p>
          )}
        </div>
        <button type="button" aria-label={s.newer} disabled={!summary.canNewer} onClick={summary.newer} className={navButton}>
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      {body}
    </section>
  );
}
