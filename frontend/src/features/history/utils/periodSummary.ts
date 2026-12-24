import type { MonthlyStatsDto } from "@/features/history/api/history";

export type SummaryPeriod = "month" | "quarter" | "year";

export interface PeriodSummary {
  /** "2026-12", "2026-Q4" or "2026". */
  key: string;
  year: number;
  /** Month 1-12 or quarter 1-4; unused for year. */
  part: number;
  expense: number;
  income: number;
  debtIncrease: number;
  debtDecrease: number;
  /** The period that contains today, so its totals are "so far". */
  isCurrent: boolean;
}

/**
 * Months to request so this year and all of last year are covered:
 * December 2026 asks for 24 (Jan 2025 to Dec 2026), March 2027 asks for 15.
 */
export const monthsToFetch = (now: Date = new Date()): number => now.getMonth() + 1 + 12;

const keyOf = (year: number, month: number, period: SummaryPeriod): { key: string; part: number } => {
  if (period === "year") return { key: String(year), part: 0 };
  if (period === "quarter") {
    const quarter = Math.floor((month - 1) / 3) + 1;
    return { key: `${year}-Q${quarter}`, part: quarter };
  }
  return { key: `${year}-${String(month).padStart(2, "0")}`, part: month };
};

/** Adds up the monthly rows into months, quarters or years, newest first. */
export const summarize = (months: MonthlyStatsDto[], period: SummaryPeriod, now: Date = new Date()): PeriodSummary[] => {
  const current = keyOf(now.getFullYear(), now.getMonth() + 1, period).key;
  const byKey = new Map<string, PeriodSummary>();

  for (const row of months) {
    const [year, month] = row.month.split("-").map(Number);
    if (Number.isNaN(year) || Number.isNaN(month)) continue;
    const { key, part } = keyOf(year, month, period);
    const entry =
      byKey.get(key) ??
      { key, year, part, expense: 0, income: 0, debtIncrease: 0, debtDecrease: 0, isCurrent: key === current };
    entry.expense += row.expense;
    entry.income += row.income;
    entry.debtIncrease += row.debtIncrease;
    entry.debtDecrease += row.debtDecrease;
    byKey.set(key, entry);
  }

  return [...byKey.values()].sort((a, b) => b.key.localeCompare(a.key));
};

/** Display name of a period: "Tháng 12/2026", "Quý 4/2026", "Năm 2026". */
export const periodTitle = (
  summary: PeriodSummary,
  period: SummaryPeriod,
  labels: { month: string; quarter: string; year: string }
): string => {
  if (period === "year") return labels.year.replace("{year}", String(summary.year));
  const template = period === "quarter" ? labels.quarter : labels.month;
  return template.replace("{part}", String(summary.part)).replace("{year}", String(summary.year));
};
