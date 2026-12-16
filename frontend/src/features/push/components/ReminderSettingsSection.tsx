"use client";

import React from "react";
import { BellRing, Loader2, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { useReminderSettings } from "@/features/user/hooks/useReminderSettings";
import type { ReminderDay } from "@/features/user/api/userApi";
import { ReminderToggle } from "./ReminderToggle";

const WEEKDAYS: {
  value: ReminderDay;
  key: "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";
}[] = [
  { value: 0, key: "sunday" },
  { value: 1, key: "monday" },
  { value: 2, key: "tuesday" },
  { value: 3, key: "wednesday" },
  { value: 4, key: "thursday" },
  { value: 5, key: "friday" },
  { value: 6, key: "saturday" },
];

const inputClassName =
  "h-11 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-ink-black outline-none transition-colors focus:border-note-yellow focus:ring-2 focus:ring-note-yellow/30 disabled:cursor-not-allowed disabled:opacity-60";

interface ReminderSettingsSectionProps {
  hasActivePush: boolean;
}

export function ReminderSettingsSection({ hasActivePush }: ReminderSettingsSectionProps) {
  const { t } = useLanguage();
  const text = t.profile.push.reminders;
  const { form, update, isLoading, loadError, isSaving, canSave, save, retry } = useReminderSettings();
  const disabled = isLoading || isSaving;

  const handleSave = async () => {
    if (!canSave) return;
    try {
      await save();
      toast.success(text.saved);
    } catch (error) {
      const parsed = parseErrorResponse(error);
      toast.error(parsed.general || text.saveFailed);
    }
  };

  return (
    <section className="space-y-4 rounded-lg bg-gray-50 p-4" aria-labelledby="reminder-settings-title">
      <div className="space-y-1">
        <h3 id="reminder-settings-title" className="flex items-center gap-2 font-semibold text-ink-black">
          <BellRing className="h-4 w-4 text-note-yellow" />
          {text.title}
        </h3>
        <p className="text-sm text-pencil-gray">{text.description}</p>
        <p className="text-sm text-pencil-gray">{text.timeNote}</p>
        {!hasActivePush ? (
          <p className="text-sm font-medium text-amber-700">{text.deviceHint}</p>
        ) : null}
      </div>

      {loadError ? (
        <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-medium text-debt-red">{text.loadFailed}</p>
          <Button
            type="button"
            variant="outline"
            onClick={retry}
            className="min-h-11 cursor-pointer border-note-yellow text-ink-black hover:bg-note-yellow/10"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            {t.common.retry}
          </Button>
        </div>
      ) : (
        <>
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm font-medium text-pencil-gray">
              <Loader2 className="h-4 w-4 animate-spin" />
              {text.loading}
            </p>
          ) : null}

          <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p id="reminder-log-label" className="font-semibold text-ink-black">
                  {text.logTitle}
                </p>
                <p id="reminder-log-description" className="text-sm text-pencil-gray">
                  {text.logDescription}
                </p>
              </div>
              <ReminderToggle
                labelId="reminder-log-label"
                descriptionId="reminder-log-description"
                checked={form.logReminderEnabled}
                disabled={disabled}
                onLabel={t.common.on}
                offLabel={t.common.off}
                onChange={(checked) => update({ logReminderEnabled: checked })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="log-reminder-time" className="block text-sm font-medium text-ink-black">
                {text.timeLabel}
              </label>
              <input
                id="log-reminder-time"
                type="time"
                value={form.logReminderTime}
                disabled={disabled}
                onChange={(event) => update({ logReminderTime: event.target.value })}
                className={inputClassName}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p id="reminder-debt-label" className="font-semibold text-ink-black">
                  {text.debtTitle}
                </p>
                <p id="reminder-debt-description" className="text-sm text-pencil-gray">
                  {text.debtDescription}
                </p>
              </div>
              <ReminderToggle
                labelId="reminder-debt-label"
                descriptionId="reminder-debt-description"
                checked={form.debtReminderEnabled}
                disabled={disabled}
                onLabel={t.common.on}
                offLabel={t.common.off}
                onChange={(checked) => update({ debtReminderEnabled: checked })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1">
                <label htmlFor="debt-reminder-day" className="block text-sm font-medium text-ink-black">
                  {text.weekdayLabel}
                </label>
                <select
                  id="debt-reminder-day"
                  value={form.debtReminderDay}
                  disabled={disabled}
                  onChange={(event) =>
                    update({ debtReminderDay: Number(event.target.value) as ReminderDay })
                  }
                  className={`${inputClassName} cursor-pointer`}
                >
                  {WEEKDAYS.map((day) => (
                    <option key={day.value} value={day.value}>
                      {text.weekdays[day.key]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 space-y-1">
                <label htmlFor="debt-reminder-time" className="block text-sm font-medium text-ink-black">
                  {text.timeLabel}
                </label>
                <input
                  id="debt-reminder-time"
                  type="time"
                  value={form.debtReminderTime}
                  disabled={disabled}
                  onChange={(event) => update({ debtReminderTime: event.target.value })}
                  className={inputClassName}
                />
              </div>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="min-h-11 w-full cursor-pointer bg-note-yellow text-ink-black hover:bg-note-yellow/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? t.common.saving : text.save}
          </Button>
        </>
      )}
    </section>
  );
}
