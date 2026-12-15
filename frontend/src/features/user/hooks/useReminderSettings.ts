"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getReminderSettings,
  updateReminderSettings,
  type ReminderDay,
  type ReminderSettings,
} from "../api/userApi";

export interface ReminderSettingsForm {
  logReminderEnabled: boolean;
  logReminderTime: string;
  debtReminderEnabled: boolean;
  debtReminderDay: ReminderDay;
  debtReminderTime: string;
}

const EMPTY_FORM: ReminderSettingsForm = {
  logReminderEnabled: false,
  logReminderTime: "",
  debtReminderEnabled: false,
  debtReminderDay: 0,
  debtReminderTime: "",
};

const toForm = (settings: ReminderSettings): ReminderSettingsForm => ({
  logReminderEnabled: settings.logReminderEnabled,
  logReminderTime: settings.logReminderTime ?? "",
  debtReminderEnabled: settings.debtReminderEnabled,
  debtReminderDay: settings.debtReminderDay,
  debtReminderTime: settings.debtReminderTime ?? "",
});

const isSameForm = (a: ReminderSettingsForm, b: ReminderSettingsForm): boolean =>
  a.logReminderEnabled === b.logReminderEnabled &&
  a.logReminderTime === b.logReminderTime &&
  a.debtReminderEnabled === b.debtReminderEnabled &&
  a.debtReminderDay === b.debtReminderDay &&
  a.debtReminderTime === b.debtReminderTime;

export const useReminderSettings = () => {
  const [form, setForm] = useState<ReminderSettingsForm>(EMPTY_FORM);
  const [saved, setSaved] = useState<ReminderSettingsForm | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await getReminderSettings();
        if (cancelled) return;
        const next = toForm(data);
        setForm(next);
        setSaved(next);
        setLoadError(false);
      } catch {
        if (!cancelled) {
          setLoadError(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setLoadError(false);
    setReloadKey((current) => current + 1);
  }, []);

  const update = useCallback((patch: Partial<ReminderSettingsForm>) => {
    setForm((current) => ({ ...current, ...patch }));
  }, []);

  const isDirty = saved !== null && !isSameForm(form, saved);
  const hasRequiredTimes =
    form.logReminderTime.trim() !== "" && form.debtReminderTime.trim() !== "";
  const canSave = !isLoading && !isSaving && saved !== null && isDirty && hasRequiredTimes;

  const save = useCallback(async () => {
    if (isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      await updateReminderSettings(form);
      setSaved(form);
    } finally {
      setIsSaving(false);
    }
  }, [form, isSaving]);

  return {
    form,
    update,
    isLoading,
    loadError,
    isSaving,
    canSave,
    save,
    retry,
  };
};
