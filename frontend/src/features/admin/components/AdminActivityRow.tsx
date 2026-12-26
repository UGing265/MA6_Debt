"use client";

import { useLanguage } from "@/context/LanguageContext";
import type { AdminActivityItem } from "../types/admin";
import { deviceLabel, formatUtc7Time, pageLabel } from "../utils/adminFormat";

/** Phone: name and time on line 1, action and device on line 2. Desktop: one line. */
export function AdminActivityRow({ item }: { item: AdminActivityItem }) {
  const { t, dateLocale } = useLanguage();
  const name = item.userName.trim() || t.admin.common.unknownUser;
  const actionText =
    item.type === "view"
      ? t.admin.activity.viewPage.replace("{page}", pageLabel(item.page, t))
      : t.admin.activity.types[item.type];
  const extraPage = item.type !== "view" && item.page ? pageLabel(item.page, t) : null;

  return (
    <div className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 border-b border-paper-line px-4 py-2.5 last:border-b-0 md:flex md:items-center md:gap-x-5 md:px-5 md:py-2">
      <span className="min-w-0 truncate text-base font-bold text-ink-black md:flex-1 md:basis-[120px]">{name}</span>
      <span className="text-right text-sm tabular-nums text-pencil-gray md:order-first md:w-12 md:flex-none md:text-left md:text-base">
        {formatUtc7Time(item.createdAt, dateLocale)}
      </span>
      <span className="min-w-0 text-sm text-pencil-gray md:flex-1 md:basis-[160px] md:text-base md:text-ink-black">
        {actionText}
        {extraPage && <span className="text-pencil-gray"> ({extraPage})</span>}
      </span>
      <span className="text-right text-sm text-pencil-gray md:w-[100px] md:flex-none md:text-left">
        {deviceLabel(item.device, t)}
      </span>
    </div>
  );
}
