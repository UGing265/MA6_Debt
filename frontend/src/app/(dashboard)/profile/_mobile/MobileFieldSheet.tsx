"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { updateProfile, type UserProfile } from "@/features/user/api/userApi";

export type ProfileField = "username" | "email";

interface MobileFieldSheetProps {
  field: ProfileField | null;
  profile: UserProfile;
  onClose: () => void;
  onSaved: (profile: UserProfile) => void;
}

export function MobileFieldSheet({ field, profile, onClose, onSaved }: MobileFieldSheetProps) {
  const { t } = useLanguage();
  const m = t.mobile.profile;
  const [shown, setShown] = useState<ProfileField>("username");
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!field) return;
    setShown(field);
    setValue(field === "username" ? profile.username : (profile.email ?? ""));
    // Reset only when the sheet opens, not after each save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field]);

  const save = async () => {
    const next = value.trim();
    if (shown === "username" && !next) {
      toast.error(t.profile.toast.usernameRequired);
      return;
    }
    const username = shown === "username" ? next : profile.username;
    const email = shown === "email" ? next || null : profile.email;
    setSaving(true);
    try {
      await updateProfile({ username, email });
      onSaved({ ...profile, username, email });
      window.dispatchEvent(new CustomEvent("profileUpdated", { detail: { username } }));
      toast.success(t.profile.toast.profileSaved);
      onClose();
    } catch (error) {
      toast.error(parseErrorResponse(error).general || t.profile.toast.profileFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={field !== null}
      onOpenChange={(o) => !o && onClose()}
      title={shown === "username" ? m.editUsername : m.editEmail}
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
      <MobileTextField
        label={shown === "username" ? t.profile.account.username : t.profile.account.email}
        value={value}
        onChange={setValue}
        type={shown === "email" ? "email" : "text"}
        placeholder={shown === "username" ? t.profile.account.usernamePlaceholder : t.profile.account.emailPlaceholder}
        autoComplete={shown === "email" ? "email" : "username"}
      />
    </BottomSheet>
  );
}
