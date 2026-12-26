import type { I18nDictionary } from "@/lib/i18n";
import type { PresencePage } from "@/features/presence/types/presence";
import type { AdminActivityItem, AdminUser, AdminUserStatus } from "../types/admin";

const UTC7_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;
export const UTC7_TIME_ZONE = "Asia/Ho_Chi_Minh";

const parseTime = (iso: string): number | null => {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : time;
};

export function utc7DateKey(iso: string): string {
  const time = parseTime(iso);
  if (time === null) return "";
  const shifted = new Date(time + UTC7_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function utc7TodayDateKey(nowMs: number = Date.now()): string {
  return utc7DateKey(new Date(nowMs).toISOString());
}

export function utc7YesterdayDateKey(nowMs: number = Date.now()): string {
  return utc7DateKey(new Date(nowMs - DAY_MS).toISOString());
}

export function utc7DayDiff(iso: string, nowMs: number = Date.now()): number {
  const time = parseTime(iso);
  if (time === null) return 0;
  return Math.floor((nowMs + UTC7_OFFSET_MS) / DAY_MS) - Math.floor((time + UTC7_OFFSET_MS) / DAY_MS);
}

const formatDate = (iso: string, dateLocale: string, options: Intl.DateTimeFormatOptions): string => {
  const time = parseTime(iso);
  if (time === null) return "";
  return new Intl.DateTimeFormat(dateLocale, { timeZone: UTC7_TIME_ZONE, ...options }).format(new Date(time));
};

export function formatUtc7Date(iso: string, dateLocale: string): string {
  return formatDate(iso, dateLocale, { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatUtc7Time(iso: string, dateLocale: string): string {
  return formatDate(iso, dateLocale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

export function formatUtc7DateTime(iso: string, dateLocale: string): string {
  return formatDate(iso, dateLocale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

const formatRecent = (diffMs: number, t: I18nDictionary): string => {
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return t.admin.time.justNow;
  if (minutes < 60) {
    return minutes === 1 ? t.admin.time.oneMinuteAgo : t.admin.time.minutesAgo.replace("{n}", String(minutes));
  }
  const hours = Math.floor(minutes / 60);
  return hours === 1 ? t.admin.time.oneHourAgo : t.admin.time.hoursAgo.replace("{n}", String(hours));
};

export function formatLastSeen(
  lastSeenAt: string | null,
  status: AdminUserStatus,
  t: I18nDictionary,
  nowMs: number = Date.now(),
): string {
  if (!lastSeenAt) return t.admin.time.neverOnline;
  if (status === "online") return t.admin.time.justNow;

  const seenMs = parseTime(lastSeenAt);
  if (seenMs === null) return t.admin.time.neverOnline;

  const days = utc7DayDiff(lastSeenAt, nowMs);
  if (status === "today" || days <= 0) {
    return formatRecent(Math.max(0, nowMs - seenMs), t);
  }
  return days === 1 ? t.admin.time.oneDayOffline : t.admin.time.daysOffline.replace("{n}", String(days));
}

const lookupPageLabel = (page: unknown, t: I18nDictionary): string | null => {
  if (typeof page !== "string" || !page) return null;
  const labels = t.admin.page as Record<string, string>;
  return Object.prototype.hasOwnProperty.call(labels, page) ? labels[page] : null;
};

export function pageLabel(page: PresencePage | string | null | undefined, t: I18nDictionary): string {
  return lookupPageLabel(page, t) ?? t.admin.page.other;
}

export function knownPageLabel(page: PresencePage | string | null | undefined, t: I18nDictionary): string | null {
  return lookupPageLabel(page, t);
}

type DeviceKey = "mobile" | "desktop" | "tablet" | "admin" | "unknown";

const deviceKey = (device: string | null): DeviceKey => {
  if (!device) return "unknown";
  const value = device.trim().toLowerCase();
  if (!value) return "unknown";
  if (/tablet|ipad/.test(value)) return "tablet";
  if (/admin/.test(value)) return "admin";
  if (/mobile|phone|android|ios/.test(value)) return "mobile";
  if (/desktop|computer|\bpc\b|web|windows|mac|linux|laptop/.test(value)) return "desktop";
  return "unknown";
};

export function deviceLabel(device: string | null, t: I18nDictionary): string {
  return t.admin.device[deviceKey(device)];
}

export function initialForUser(user: AdminUser): string {
  const source = user.name.trim() || user.email?.trim() || "";
  if (!source) return "?";
  return Array.from(source)[0]?.toUpperCase() ?? "?";
}

export function sortUsersOnlineFirst(users: AdminUser[]): AdminUser[] {
  return [...users].sort((a, b) => Number(b.status === "online") - Number(a.status === "online"));
}

export interface ActivityDayGroup {
  key: string;
  items: AdminActivityItem[];
}

export function groupActivityByDay(items: AdminActivityItem[]): ActivityDayGroup[] {
  const groups: ActivityDayGroup[] = [];
  for (const item of items) {
    const key = utc7DateKey(item.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, items: [item] });
    }
  }
  return groups;
}
