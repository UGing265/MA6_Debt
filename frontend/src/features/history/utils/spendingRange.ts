/** How many days, months or quarters the spending chart shows. Shared by the desktop and mobile charts. */
export type SpendingRangePeriod = "day" | "month" | "quarter";

/** Quick picks per period; any other number in 1..max can be typed in. */
export const SPENDING_RANGE_PRESETS: Record<SpendingRangePeriod, number[]> = {
  day: [7, 14, 30],
  month: [3, 6, 12],
  quarter: [4, 8],
};

/** Same caps as the backend spending-stats endpoint. */
export const SPENDING_RANGE_MAX: Record<SpendingRangePeriod, number> = {
  day: 90,
  month: 24,
  quarter: 12,
};

export const DEFAULT_SPENDING_RANGE: Record<SpendingRangePeriod, number> = {
  day: 7,
  month: 6,
  quarter: 4,
};

/** Parses a typed count; returns null when it is not a whole number in 1..max. */
export function parseSpendingRange(input: string, period: SpendingRangePeriod): number | null {
  const value = Number(input.trim());
  if (!Number.isInteger(value) || value < 1 || value > SPENDING_RANGE_MAX[period]) return null;
  return value;
}

/** Label template key for a period, e.g. "{count} ngày". */
export const SPENDING_RANGE_LABEL_KEY = {
  day: "spendingRangeDay",
  month: "spendingRangeMonth",
  quarter: "spendingRangeQuarter",
} as const satisfies Record<SpendingRangePeriod, string>;
