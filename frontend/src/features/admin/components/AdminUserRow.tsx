"use client";

import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import type { AdminUser } from "../types/admin";
import { deviceLabel, formatLastSeen, initialForUser, knownPageLabel } from "../utils/adminFormat";
import { AdminStatus } from "./AdminStatus";
import { AdminUserExpanded } from "./AdminUserExpanded";

interface AdminUserRowProps {
  user: AdminUser;
  expanded: boolean;
  asking: boolean;
  busy: boolean;
  onToggle: () => void;
  onAskLock: () => void;
  onCancelAsk: () => void;
  onLock: () => void;
  onUnlock: () => void;
  onViewLog: () => void;
}

export function AdminUserRow({
  user,
  expanded,
  asking,
  busy,
  onToggle,
  onAskLock,
  onCancelAsk,
  onLock,
  onUnlock,
  onViewLog,
}: AdminUserRowProps) {
  const { t } = useLanguage();
  const name = user.name.trim() || t.admin.common.unknownUser;
  const email = user.email?.trim();
  const isOnline = user.status === "online";
  const page = knownPageLabel(user.page, t);
  let pageText = "";
  if (page) {
    const template = isOnline ? t.admin.users.viewing : t.admin.users.lastViewed;
    pageText = template.replace("{page}", page);
  }
  // Never online: the status says it all, the page, device and last seen would only repeat "unknown".
  const neverOnline = !user.lastSeenAt && user.status !== "locked";
  const lastSeenText = neverOnline ? "" : formatLastSeen(user.lastSeenAt, user.status, t);
  const device = neverOnline ? "" : deviceLabel(user.device, t);
  const statusLabel = neverOnline ? t.admin.time.neverOnline : t.admin.status[user.status];
  const detailLine = [pageText, device, lastSeenText].filter(Boolean).join(", ");

  return (
    <div className="border-b border-paper-line last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={cn(
          "grid min-h-[68px] w-full cursor-pointer grid-cols-1 gap-x-4 px-4 py-3 text-left transition-colors md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)] md:items-center md:px-5",
          expanded ? "bg-note-yellow-soft" : "bg-white hover:bg-note-yellow-soft/40",
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="grid size-11 flex-none place-items-center rounded-full bg-paper-chip text-lg font-bold text-amber-ink"
          >
            {initialForUser(user)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-3">
              <span className="truncate text-base font-bold text-ink-black">{name}</span>
              <span className="flex-none md:hidden">
                <AdminStatus status={user.status} label={statusLabel} />
              </span>
            </span>
            {email ? <span className="hidden truncate text-sm text-pencil-gray md:block">{email}</span> : null}
            {detailLine && <span className="block truncate text-sm text-pencil-gray md:hidden">{detailLine}</span>}
          </span>
        </span>
        <span className="hidden min-w-0 md:block">
          <AdminStatus status={user.status} label={statusLabel} />
        </span>
        <span className="hidden min-w-0 text-sm font-semibold text-ink-black md:block">{pageText}</span>
        <span className="hidden min-w-0 text-sm font-semibold text-ink-black md:block">{device}</span>
        <span className="hidden min-w-0 items-center gap-1 text-sm font-semibold text-ink-black md:flex">
          {lastSeenText}
          <ChevronDown
            className={cn("size-4 flex-none text-pencil-gray transition-transform", expanded && "rotate-180")}
            aria-hidden
          />
        </span>
      </button>

      {expanded && (
        <AdminUserExpanded
          user={user}
          asking={asking}
          busy={busy}
          onAskLock={onAskLock}
          onCancelAsk={onCancelAsk}
          onLock={onLock}
          onUnlock={onUnlock}
          onViewLog={onViewLog}
        />
      )}
    </div>
  );
}
