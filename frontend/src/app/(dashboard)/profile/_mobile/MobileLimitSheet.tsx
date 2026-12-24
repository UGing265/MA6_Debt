"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { BigAmount } from "@/components/mobile/BigAmount";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { Keypad } from "@/components/mobile/Keypad";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { updateDailySpendingLimit } from "@/features/user/api/userApi";
import { usePhysicalKeypad } from "@/hooks/usePhysicalKeypad";
import { applyKeypadKey } from "@/lib/utils/keypadValue";

const MAX_LIMIT = 999_999_999_999;

interface MobileLimitSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number | null;
  /** Called after the API accepted the new limit (limit becomes enabled). */
  onSaved: (amount: number) => void;
}

export function MobileLimitSheet({ open, onOpenChange, amount, onSaved }: MobileLimitSheetProps) {
  const { t } = useLanguage();
  const [value, setValue] = useState(0);
  const [fresh, setFresh] = useState(true);
  const [bump, setBump] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValue(amount ?? 0);
      setFresh(true);
    }
  }, [open, amount]);

  const onKey = useCallback(
    (key: string) => {
      setValue((v) => applyKeypadKey(v, key, { fresh, max: MAX_LIMIT }));
      setFresh(false);
      setBump((b) => b + 1);
    },
    [fresh]
  );
  usePhysicalKeypad(open, onKey);

  const save = async () => {
    if (value <= 0) {
      toast.error(t.profile.toast.dailyLimitInvalid);
      return;
    }
    setSaving(true);
    try {
      await updateDailySpendingLimit({ enabled: true, amount: value });
      toast.success(t.profile.toast.dailyLimitSaved);
      onSaved(value);
      onOpenChange(false);
    } catch (error) {
      toast.error(parseErrorResponse(error).general || t.profile.toast.dailyLimitFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t.profile.dailyLimit.amount}
      footer={
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="h-[52px] w-full cursor-pointer rounded-2xl bg-note-yellow text-lg font-bold disabled:opacity-60"
        >
          {saving ? t.mobile.common.saving : t.mobile.common.save}
        </button>
      }
    >
      <BigAmount
        value={value}
        active
        bump={bump}
        currencyLabel={t.mobile.common.currency}
        ariaLabel={t.profile.dailyLimit.amount}
      />
      <Keypad onKey={onKey} deleteLabel={t.mobile.common.deleteDigit} />
    </BottomSheet>
  );
}
