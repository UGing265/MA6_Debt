"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { changePassword } from "@/features/user/api/userApi";

interface MobilePasswordSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobilePasswordSheet({ open, onOpenChange }: MobilePasswordSheetProps) {
  const { t } = useLanguage();
  const m = t.mobile.profile;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const toggleLabels = { show: t.a11y.showPassword, hide: t.a11y.hidePassword };
  const mismatch = confirm !== "" && confirm !== next;

  useEffect(() => {
    if (open) {
      setCurrent("");
      setNext("");
      setConfirm("");
    }
  }, [open]);

  const validate = () => {
    const toastText = t.profile.toast;
    if (!current) return toastText.currentPasswordRequired;
    if (!next) return toastText.newPasswordRequired;
    if (next.length < 6) return toastText.passwordTooShort;
    if (next !== confirm) return toastText.passwordMismatch;
    if (next === current) return toastText.passwordSame;
    return null;
  };

  const submit = async () => {
    const toastText = t.profile.toast;
    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      toast.success(toastText.passwordChanged);
      onOpenChange(false);
    } catch (e) {
      toast.error(parseErrorResponse(e).general || toastText.passwordFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={m.passwordTitle}
      footer={
        <button
          type="button"
          onClick={submit}
          disabled={saving}
          className="h-[52px] w-full cursor-pointer rounded-2xl bg-note-yellow text-lg font-bold disabled:opacity-60"
        >
          {saving ? t.mobile.common.saving : m.change}
        </button>
      }
    >
      <MobileTextField
        label={m.currentPassword}
        type="password"
        toggleLabels={toggleLabels}
        value={current}
        onChange={setCurrent}
        autoComplete="current-password"
      />
      <MobileTextField
        label={m.newPassword}
        type="password"
        toggleLabels={toggleLabels}
        value={next}
        onChange={setNext}
        autoComplete="new-password"
      />
      <MobileTextField
        label={m.confirmPassword}
        type="password"
        toggleLabels={toggleLabels}
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
        error={mismatch ? m.passwordMismatch : undefined}
      />
    </BottomSheet>
  );
}
