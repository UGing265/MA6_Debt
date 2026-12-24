"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { ActionSheet } from "@/components/mobile/ActionSheet";
import { MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileSwitchRow } from "@/components/mobile/MobileSwitchRow";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { usePushNotifications } from "@/features/push/hooks/usePushNotifications";
import type { ReminderDay } from "@/features/user/api/userApi";
import { useReminderSettings } from "@/features/user/hooks/useReminderSettings";
import { MobileTimeRow } from "./MobileTimeRow";

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

export function MobileNotificationsGroup() {
  const { t } = useLanguage();
  const m = t.mobile.profile;
  const text = t.profile.push.reminders;
  const push = usePushNotifications();
  const { form, update, isLoading, loadError, isSaving, canSave, save, retry } = useReminderSettings();
  const [dayOpen, setDayOpen] = useState(false);
  const disabled = isLoading || isSaving;

  const run = async (action: () => Promise<unknown>, fallback: string, ok?: string) => {
    try {
      await action();
      if (ok) toast.success(ok);
    } catch (error) {
      toast.error(parseErrorResponse(error).general || fallback);
    }
  };

  const togglePush = async (on: boolean) => {
    if (!on) {
      await run(push.disable, t.profile.push.toast.disableFailed, t.profile.push.toast.disabled);
      return;
    }
    await run(
      async () => {
        if (await push.enable()) toast.success(t.profile.push.toast.enabled);
        else toast.error(t.profile.push.toast.permissionDenied);
      },
      t.profile.push.toast.enableFailed
    );
  };

  let pushSub: string | undefined;
  if (!push.isSupported) pushSub = t.profile.push.unsupported;
  else if (push.permission === "denied") pushSub = t.profile.push.permissionBlocked;

  const saveReminders = () => run(save, text.saveFailed, text.saved);

  return (
    <>
      <MobileSectionHeader title={m.notifications} />
      <MobileGroup>
        <MobileSwitchRow
          label={m.push}
          sub={pushSub}
          checked={push.isSubscribed}
          disabled={!push.isSupported || push.isBusy || push.permission === "denied"}
          onChange={togglePush}
        />
        {push.isSubscribed && (
          <MobileListRow
            variant="plain"
            title={m.pushTest}
            chevron
            onClick={() => run(push.sendTest, t.profile.push.toast.testFailed, t.profile.push.toast.testSent)}
          />
        )}
      </MobileGroup>

      {loadError ? (
        <MobileGroup>
          <div className="px-4 py-3">
            <p className="font-semibold text-support-red">{text.loadFailed}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-2 min-h-11 cursor-pointer font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink"
            >
              {t.mobile.common.retry}
            </button>
          </div>
        </MobileGroup>
      ) : (
        <>
          <MobileGroup>
            <MobileSwitchRow
              label={m.logReminder}
              sub={text.logDescription}
              checked={form.logReminderEnabled}
              disabled={disabled}
              onChange={(v) => update({ logReminderEnabled: v })}
            />
            <MobileTimeRow
              label={m.time}
              value={form.logReminderTime}
              disabled={disabled}
              onChange={(v) => update({ logReminderTime: v })}
            />
          </MobileGroup>
          <MobileGroup>
            <MobileSwitchRow
              label={m.debtReminder}
              sub={text.debtDescription}
              checked={form.debtReminderEnabled}
              disabled={disabled}
              onChange={(v) => update({ debtReminderEnabled: v })}
            />
            <MobileValueRow
              label={m.weekday}
              value={text.weekdays[WEEKDAYS[form.debtReminderDay]]}
              onClick={disabled ? undefined : () => setDayOpen(true)}
            />
            <MobileTimeRow
              label={m.time}
              value={form.debtReminderTime}
              disabled={disabled}
              onChange={(v) => update({ debtReminderTime: v })}
            />
          </MobileGroup>
          {(canSave || isSaving) && (
            <button
              type="button"
              onClick={saveReminders}
              disabled={!canSave}
              className="mb-2 h-[52px] w-full cursor-pointer rounded-2xl bg-note-yellow text-lg font-bold disabled:opacity-60"
            >
              {isSaving ? t.mobile.common.saving : text.save}
            </button>
          )}
        </>
      )}
      <p className="px-1 pb-1 text-sm text-pencil-gray">{text.timeNote}</p>
      {!push.isSubscribed && <p className="px-1 pb-1 text-sm font-semibold text-amber-ink">{text.deviceHint}</p>}

      <ActionSheet
        open={dayOpen}
        onOpenChange={setDayOpen}
        title={text.weekdayLabel}
        items={WEEKDAYS.map((key, index) => ({
          key,
          icon: <CalendarDays />,
          label: text.weekdays[key],
          onSelect: () => update({ debtReminderDay: index as ReminderDay }),
        }))}
      />
    </>
  );
}
