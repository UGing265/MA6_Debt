"use client";

import type { ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { AdminUser } from "../types/admin";
import { deviceLabel, formatUtc7Date, formatUtc7DateTime } from "../utils/adminFormat";

interface AdminUserExpandedProps {
  user: AdminUser;
  asking: boolean;
  busy: boolean;
  onAskLock: () => void;
  onCancelAsk: () => void;
  onLock: () => void;
  onUnlock: () => void;
  onViewLog: () => void;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="min-w-0">
      <span className="block text-sm font-semibold text-pencil-gray">{label}</span>
      <span className="block text-[15px] font-semibold text-ink-black">{children}</span>
    </span>
  );
}

export function AdminUserExpanded({
  user,
  asking,
  busy,
  onAskLock,
  onCancelAsk,
  onLock,
  onUnlock,
  onViewLog,
}: AdminUserExpandedProps) {
  const { t, dateLocale } = useLanguage();
  const name = user.name.trim() || t.admin.common.unknownUser;
  const createdText = formatUtc7Date(user.createdAt, dateLocale) || t.admin.common.notSet;
  const lastSeenText = user.lastSeenAt
    ? formatUtc7DateTime(user.lastSeenAt, dateLocale)
    : t.admin.time.neverOnline;
  const showLockConfirm = asking && user.status !== "locked";

  return (
    <div className="bg-note-yellow-soft px-4 pb-4 sm:px-5 sm:pl-[68px]">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Fact label={t.admin.users.createdAt}>{createdText}</Fact>
        <Fact label={t.admin.users.lastSeen}>{lastSeenText}</Fact>
        <Fact label={t.admin.users.device}>{deviceLabel(user.device, t)}</Fact>
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onViewLog}
            className="min-h-11 cursor-pointer rounded-[14px] bg-note-yellow px-4 text-[15px] font-bold text-ink-black transition-colors hover:bg-amber-300"
          >
            {t.admin.users.viewLog}
          </button>
          {user.status === "locked" ? (
            <button
              type="button"
              disabled={busy}
              onClick={onUnlock}
              className="min-h-11 cursor-pointer rounded-[14px] bg-white px-4 text-[15px] font-bold text-ink-black transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? t.admin.users.unlocking : t.admin.users.unlock}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={asking ? onCancelAsk : onAskLock}
              aria-expanded={asking}
              className="min-h-11 cursor-pointer rounded-[14px] bg-white px-4 text-[15px] font-bold text-support-red transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t.admin.users.lock}
            </button>
          )}
        </div>
      </div>

      {showLockConfirm && (
        <div
          role="alertdialog"
          aria-label={t.admin.users.lock}
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-amber-200 pt-3 text-base"
        >
          <span className="min-w-0 flex-1 basis-[300px]">
            <strong className="font-bold">{t.admin.users.lockQuestion.replace("{name}", name)}</strong>{" "}
            <span>{t.admin.users.lockWarning}</span>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={onCancelAsk}
            className="min-h-11 cursor-pointer rounded-[14px] bg-transparent px-4 text-[15px] font-bold text-ink-black disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onLock}
            className="min-h-11 cursor-pointer rounded-[14px] bg-support-red px-5 text-[15px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? t.admin.users.locking : t.admin.users.lock}
          </button>
        </div>
      )}
    </div>
  );
}
