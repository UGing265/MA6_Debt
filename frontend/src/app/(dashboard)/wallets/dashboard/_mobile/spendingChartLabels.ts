export type SpendingPeriod = "day" | "month" | "quarter";

/** Compact axis/bar label: 850k, 1.2M. */
export const shortAmount = (value: number): string => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(Math.round(value));
};

/** Parses the API label ("2026-07-23", "2026-07", "2026-Q3") without timezone shifts. */
const parseDate = (label: string): { year: number; month: number; day: number } | null => {
  const [year, month, day] = label.split("-").map(Number);
  if (Number.isNaN(year) || Number.isNaN(month)) return null;
  return { year, month, day: day === undefined || Number.isNaN(day) ? 1 : day };
};

const quarterLabel = (label: string): string => {
  const [year, q] = label.split("-");
  return q ? `${q}/${year.slice(-2)}` : label;
};

/** Short x-axis label under each bar. */
export const axisLabel = (label: string, period: SpendingPeriod, locale: string, todayLabel: string): string => {
  if (period === "quarter") return quarterLabel(label);
  const parts = parseDate(label);
  if (!parts) return label;
  const date = new Date(parts.year, parts.month - 1, parts.day);
  if (period === "month") return `${parts.month}/${String(parts.year).slice(-2)}`;
  if (date.toDateString() === new Date().toDateString()) return todayLabel;
  return date.toLocaleDateString(locale, { day: "numeric", month: "numeric" });
};

/** Longer label for the detail line of the tapped bar. */
export const detailLabel = (label: string, period: SpendingPeriod, locale: string): string => {
  if (period === "quarter") return quarterLabel(label);
  const parts = parseDate(label);
  if (!parts) return label;
  const date = new Date(parts.year, parts.month - 1, parts.day);
  if (period === "month") return `${parts.month}/${parts.year}`;
  return date.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "numeric", year: "numeric" });
};
