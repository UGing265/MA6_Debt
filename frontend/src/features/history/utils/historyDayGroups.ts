import type { HistoryDto } from "../types/history";

export interface HistoryDayGroup {
  key: string;
  /** Local date of the group; null for rows without a valid date. */
  date: Date | null;
  rows: HistoryDto[];
}

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/** Rows grouped by local date, keeping the given order. */
export const groupHistoryByDay = (items: HistoryDto[]): HistoryDayGroup[] => {
  const map = new Map<string, HistoryDayGroup>();
  for (const item of items) {
    const date = new Date(item.transactionDate || item.createdAt);
    const valid = !Number.isNaN(date.getTime());
    const key = valid ? dayKey(date) : "invalid";
    let group = map.get(key);
    if (!group) {
      group = { key, date: valid ? date : null, rows: [] };
      map.set(key, group);
    }
    group.rows.push(item);
  }
  return [...map.values()];
};

/** "Hôm nay", "Hôm qua" or the date, e.g. 21/12/2026. */
export const dayGroupLabel = (
  date: Date | null,
  locale: string,
  labels: { today: string; yesterday: string },
  now: Date = new Date()
): string => {
  if (!date) return "-";
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey(date) === dayKey(now)) return labels.today;
  if (dayKey(date) === dayKey(yesterday)) return labels.yesterday;
  return date.toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
};
