"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { lockUser, unlockUser } from "../api/adminApi";
import { useAdminUsers } from "../hooks/useAdminUsers";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import type { AdminUser, AdminUserStatusFilter } from "../types/admin";
import { adminErrorMessage } from "../utils/adminError";
import { sortUsersOnlineFirst } from "../utils/adminFormat";
import { AdminCard, AdminToolbar, adminListClass } from "./AdminCard";
import { AdminFilterMenu, type AdminFilterOption } from "./AdminFilterMenu";
import { AdminSearchField } from "./AdminSearchField";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "./AdminStatePanel";
import { AdminUserRow } from "./AdminUserRow";

const SEARCH_DEBOUNCE_MS = 300;

export function AdminUsersView() {
  const { t } = useLanguage();
  const router = useRouter();
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<AdminUserStatusFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [askingId, setAskingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const { data, isLoading, error, retry, refresh } = useAdminUsers(search, status);
  const users = useMemo(() => sortUsersOnlineFirst(data?.users ?? []), [data]);
  const counts = data?.counts;

  const statusOptions: AdminFilterOption<AdminUserStatusFilter>[] = [
    { value: "all", label: t.common.all, count: counts?.all ?? 0 },
    { value: "online", label: t.admin.status.online, count: counts?.online ?? 0 },
    { value: "today", label: t.admin.status.today, count: counts?.today ?? 0 },
    { value: "idle", label: t.admin.status.idle, count: counts?.idle ?? 0 },
    { value: "signedOut", label: t.admin.status.signedOut, count: counts?.signedOut ?? 0 },
    { value: "locked", label: t.admin.status.locked, count: counts?.locked ?? 0 },
  ];

  const displayName = (user: AdminUser) => user.name.trim() || t.admin.common.unknownUser;

  const handleToggle = (userId: string) => {
    setAskingId(null);
    setExpandedId((prev) => (prev === userId ? null : userId));
  };

  const handleViewLog = (user: AdminUser) => {
    const params = new URLSearchParams({ userId: user.id });
    if (user.name.trim()) params.set("name", user.name.trim());
    router.push(`/admin/activity?${params.toString()}`);
  };

  const handleLock = async (user: AdminUser) => {
    setBusyId(user.id);
    try {
      await lockUser(user.id);
      toast.success(t.admin.users.lockedToast.replace("{name}", displayName(user)));
      setAskingId(null);
      void refresh();
    } catch (err) {
      toast.error(adminErrorMessage(err, t.admin.users.actionFailed));
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlock = async (user: AdminUser) => {
    setBusyId(user.id);
    try {
      await unlockUser(user.id);
      toast.success(t.admin.users.unlockedToast.replace("{name}", displayName(user)));
      void refresh();
    } catch (err) {
      toast.error(adminErrorMessage(err, t.admin.users.actionFailed));
    } finally {
      setBusyId(null);
    }
  };

  let content: ReactNode;
  if (isLoading) {
    content = <AdminLoadingState label={t.admin.users.loading} />;
  } else if (error) {
    content = <AdminErrorState message={error} retryLabel={t.common.retry} onRetry={() => void retry()} />;
  } else if (users.length === 0) {
    content = <AdminEmptyState label={t.admin.users.empty} />;
  } else {
    content = (
      <div className={adminListClass}>
        {users.map((user) => (
          <AdminUserRow
            key={user.id}
            user={user}
            expanded={expandedId === user.id}
            asking={askingId === user.id}
            busy={busyId === user.id}
            onToggle={() => handleToggle(user.id)}
            onAskLock={() => setAskingId(user.id)}
            onCancelAsk={() => setAskingId(null)}
            onLock={() => void handleLock(user)}
            onUnlock={() => void handleUnlock(user)}
            onViewLog={() => handleViewLog(user)}
          />
        ))}
      </div>
    );
  }

  return (
    <AdminCard>
      <AdminToolbar>
        <AdminSearchField
          value={searchInput}
          onChange={setSearchInput}
          placeholder={t.admin.users.searchPlaceholder}
          ariaLabel={t.admin.users.searchPlaceholder}
        />
        <AdminFilterMenu
          value={status}
          options={statusOptions}
          onChange={setStatus}
          ariaLabel={t.admin.users.filterByStatus}
        />
      </AdminToolbar>

      {content}
    </AdminCard>
  );
}
