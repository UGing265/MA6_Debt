"use client";

import { useEffect, useMemo, useState } from "react";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileEmptyText, MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { logout } from "@/features/auth/api/auth";
import { getProfile, getUserPreferences, type UserProfile } from "@/features/user/api/userApi";
import { MobileAccountGroup } from "./MobileAccountGroup";
import { MobileNotificationsGroup } from "./MobileNotificationsGroup";
import { MobilePrivacyGroup } from "./MobilePrivacyGroup";

export function MobileSettingsScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const header = useMemo(() => ({ title: t.profile.title }), [t.profile.title]);
  useMobileHeader(header);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [limit, setLimit] = useState<{ enabled: boolean; amount: number | null }>({ enabled: false, amount: null });
  const [failed, setFailed] = useState(false);
  const loadFailedText = t.profile.toast.loadFailed;

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProfile(), getUserPreferences()])
      .then(([data, prefs]) => {
        if (cancelled) return;
        setProfile(data);
        setLimit({ enabled: prefs.dailySpendingLimitEnabled, amount: prefs.dailySpendingLimitAmount });
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        toast.error(loadFailedText);
      });
    return () => {
      cancelled = true;
    };
    // Load once; the toast text is only read on failure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirrors the dashboard layout sign-out.
  const signOut = () => {
    logout()
      .catch(() => undefined)
      .then(() => router.replace("/login"));
  };

  return (
    <div className="px-4 pb-6">
      {profile ? (
        <>
          <MobileAccountGroup profile={profile} onProfileChange={setProfile} />
          <MobilePrivacyGroup limit={limit} onLimitChange={setLimit} />
        </>
      ) : (
        <MobileEmptyText>{failed ? t.mobile.common.loadError : t.profile.loadingTitle}</MobileEmptyText>
      )}
      <MobileNotificationsGroup />
      <MobileGroup>
        <MobileListRow
          variant="plain"
          avatar={<LogOut />}
          tone="danger"
          title={t.mobile.profile.signOut}
          onClick={signOut}
        />
      </MobileGroup>
    </div>
  );
}
