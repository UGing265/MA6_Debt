"use client";

import { useState } from "react";
import { MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import type { UserProfile } from "@/features/user/api/userApi";
import { MobileFieldSheet, type ProfileField } from "./MobileFieldSheet";
import { MobilePasswordSheet } from "./MobilePasswordSheet";

interface MobileAccountGroupProps {
  profile: UserProfile;
  onProfileChange: (profile: UserProfile) => void;
}

export function MobileAccountGroup({ profile, onProfileChange }: MobileAccountGroupProps) {
  const { t, dateLocale } = useLanguage();
  const m = t.mobile.profile;
  const [field, setField] = useState<ProfileField | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const joined = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(dateLocale, { day: "numeric", month: "long", year: "numeric" })
    : m.noEmail;

  return (
    <>
      <MobileSectionHeader title={m.account} />
      <MobileGroup>
        <MobileValueRow label={m.displayName} value={profile.name || profile.username} />
        <MobileValueRow label={m.username} value={profile.username} onClick={() => setField("username")} />
        <MobileValueRow label={m.email} value={profile.email || m.noEmail} onClick={() => setField("email")} />
        <MobileValueRow label={m.memberSince} value={joined} />
        <MobileValueRow label={m.password} value={m.change} onClick={() => setPasswordOpen(true)} />
      </MobileGroup>
      <MobileFieldSheet
        field={field}
        profile={profile}
        onClose={() => setField(null)}
        onSaved={onProfileChange}
      />
      <MobilePasswordSheet open={passwordOpen} onOpenChange={setPasswordOpen} />
    </>
  );
}
