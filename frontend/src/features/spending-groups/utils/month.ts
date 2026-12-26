const pad = (n: number) => String(n).padStart(2, "0");

/** Current month as YYYY-MM in UTC+7. */
export const currentMonth = (): string => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 7);

/** Moves a YYYY-MM string by `delta` months. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** "Tháng 12/2026" in Vietnamese, "December 2026" otherwise. */
export function monthTitle(month: string, locale: string, vietnameseLabel: string): string {
  const [y, m] = month.split("-").map(Number);
  if (locale === "vi") return vietnameseLabel.replace("{month}", pad(m)).replace("{year}", String(y));
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
