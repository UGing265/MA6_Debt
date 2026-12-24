"use client";

import { useState } from "react";
import { Languages } from "lucide-react";
import { toast } from "sonner";
import { ActionSheet } from "@/components/mobile/ActionSheet";
import { MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { MobileSwitchRow } from "@/components/mobile/MobileSwitchRow";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { usePrivacy } from "@/context/PrivacyContext";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { updateDailySpendingLimit } from "@/features/user/api/userApi";
import { MobileLimitSheet } from "./MobileLimitSheet";

interface MobileLimitState {
  enabled: boolean;
  amount: number | null;
}

interface MobilePrivacyGroupProps {
  limit: MobileLimitState;
  onLimitChange: (limit: MobileLimitState) => void;
}

export function MobilePrivacyGroup({ limit, onLimitChange }: MobilePrivacyGroupProps) {
  const { t, locale, setLocale } = useLanguage();
  const { hideAmount, setHideAmount } = usePrivacy();
  const money = useMobileAmount();
  const m = t.mobile.profile;
  const [langOpen, setLangOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggleLimit = async (enabled: boolean) => {
    // Turning on needs a valid amount first, same rule as desktop.
    if (enabled && !limit.amount) {
      setLimitOpen(true);
      return;
    }
    setBusy(true);
    try {
      await updateDailySpendingLimit({ enabled, amount: enabled ? limit.amount : null });
      onLimitChange({ enabled, amount: limit.amount });
      toast.success(t.profile.toast.dailyLimitSaved);
    } catch (error) {
      toast.error(parseErrorResponse(error).general || t.profile.toast.dailyLimitFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <MobileSectionHeader title={m.privacy} />
      <MobileGroup>
        <MobileValueRow
          label={m.language}
          value={locale === "vi" ? m.vietnamese : m.english}
          onClick={() => setLangOpen(true)}
        />
        <MobileSwitchRow
          label={m.hideAmounts}
          sub={t.profile.display.hideDescription.replace("{mask}", "•••")}
          checked={hideAmount}
          onChange={setHideAmount}
        />
        <MobileSwitchRow
          label={m.dailyLimit}
          sub={t.profile.dailyLimit.description}
          checked={limit.enabled}
          disabled={busy}
          onChange={toggleLimit}
        />
        {limit.enabled && (
          <MobileValueRow
            label={m.dailyLimitAmount}
            value={limit.amount ? money.withCurrency(limit.amount) : m.notSet}
            onClick={() => setLimitOpen(true)}
          />
        )}
      </MobileGroup>
      <ActionSheet
        open={langOpen}
        onOpenChange={setLangOpen}
        title={m.language}
        items={[
          { key: "vi", icon: <Languages />, label: m.vietnamese, onSelect: () => setLocale("vi") },
          { key: "en", icon: <Languages />, label: m.english, onSelect: () => setLocale("en") },
        ]}
      />
      <MobileLimitSheet
        open={limitOpen}
        onOpenChange={setLimitOpen}
        amount={limit.amount}
        onSaved={(amount) => onLimitChange({ enabled: true, amount })}
      />
    </>
  );
}
