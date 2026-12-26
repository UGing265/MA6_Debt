"use client";

import { useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { useAdminActivity } from "../hooks/useAdminActivity";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import type { AdminActivityTypeFilter } from "../types/admin";
import {
  formatUtc7Date,
  groupActivityByDay,
  utc7TodayDateKey,
  utc7YesterdayDateKey,
} from "../utils/adminFormat";
import { AdminActivityRow } from "./AdminActivityRow";
import { AdminCard, AdminToolbar, adminListClass } from "./AdminCard";
import { AdminFilterMenu, type AdminFilterOption } from "./AdminFilterMenu";
import { AdminSearchField } from "./AdminSearchField";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "./AdminStatePanel";

const SEARCH_DEBOUNCE_MS = 300;

export function AdminActivityView() {
  const { t, dateLocale } = useLanguage();
  const router = useRouter();
  const pathname = usePathname() ?? "/admin/activity";
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId")?.trim() || null;
  const userNameParam = searchParams.get("name")?.trim() || "";
  const [searchInput, setSearchInput] = useState("");
  const [type, setType] = useState<AdminActivityTypeFilter>("all");
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const { items, hasMore, isLoading, isLoadingMore, error, loadMoreError, retry, loadMore } =
    useAdminActivity({ search, type, userId });

  const typeOptions: AdminFilterOption<AdminActivityTypeFilter>[] = [
    { value: "all", label: t.common.all },
    { value: "login", label: t.admin.activity.types.login },
    { value: "logout", label: t.admin.activity.types.logout },
    { value: "write", label: t.admin.activity.types.write },
    { value: "view", label: t.admin.activity.types.view },
    { value: "locked", label: t.admin.activity.types.locked },
    { value: "unlocked", label: t.admin.activity.types.unlocked },
  ];

  const groups = useMemo(() => groupActivityByDay(items), [items]);
  const todayKey = utc7TodayDateKey();
  const yesterdayKey = utc7YesterdayDateKey();
  const activeUserName =
    userNameParam ||
    items.find((item) => item.userId === userId)?.userName.trim() ||
    t.admin.common.unknownUser;

  const clearUserFilter = () => router.replace(pathname, { scroll: false });

  let content: ReactNode;
  if (isLoading) {
    content = <AdminLoadingState label={t.admin.activity.loading} />;
  } else if (error) {
    content = <AdminErrorState message={error} retryLabel={t.common.retry} onRetry={() => void retry()} />;
  } else if (items.length === 0) {
    content = <AdminEmptyState label={t.admin.activity.empty} />;
  } else {
    content = (
      <>
        <div className={adminListClass}>
          {groups.map((group) => {
            let dayLabel = formatUtc7Date(group.items[0].createdAt, dateLocale) || t.common.noData;
            if (group.key === todayKey) dayLabel = t.admin.activity.today;
            else if (group.key === yesterdayKey) dayLabel = t.admin.activity.yesterday;

            return (
              <div key={group.key || group.items[0].id}>
                <div className="bg-white px-4 pb-1.5 pt-3 text-sm font-bold text-pencil-gray md:px-5">
                  {dayLabel}
                </div>
                {group.items.map((item) => (
                  <AdminActivityRow key={item.id} item={item} />
                ))}
              </div>
            );
          })}
        </div>

        {hasMore && (
          <div className="flex flex-col items-center gap-2 pt-1">
            {loadMoreError && (
              <p className="text-sm font-semibold text-support-red">{loadMoreError}</p>
            )}
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => void loadMore()}
              className="min-h-11 cursor-pointer rounded-[14px] border border-neutral-gray-200 bg-white px-5 text-[15px] font-bold text-ink-black transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoadingMore ? t.admin.activity.loadingMore : t.admin.activity.loadMore}
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <AdminCard>
      <AdminToolbar>
        <AdminSearchField
          value={searchInput}
          onChange={setSearchInput}
          placeholder={t.admin.activity.searchPlaceholder}
          ariaLabel={t.admin.activity.searchPlaceholder}
        />
        <AdminFilterMenu
          value={type}
          options={typeOptions}
          onChange={setType}
          ariaLabel={t.admin.activity.filterByType}
        />
      </AdminToolbar>

      {userId && (
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-pencil-gray">
          <span>{t.admin.activity.userFilter.replace("{name}", activeUserName)}</span>
          <button
            type="button"
            onClick={clearUserFilter}
            className="min-h-11 cursor-pointer rounded-[14px] border border-neutral-gray-200 bg-white px-3 text-sm font-bold text-ink-black transition-colors hover:bg-gray-50"
          >
            {t.admin.activity.clearUserFilter}
          </button>
        </div>
      )}

      {content}
    </AdminCard>
  );
}
