"use client";

import { useMemo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { usePrivacy } from "@/context/PrivacyContext";

const MASK = "••••••";

/** Mobile money text (mockup style). Re-renders when privacy flips. */
export function useMobileAmount() {
  const { hideAmount, tempShow } = usePrivacy();
  const { t } = useLanguage();
  const currency = t.mobile.common.currency;
  const masked = hideAmount && !tempShow;

  return useMemo(() => {
    const plain = (n: number) => (masked ? MASK : n.toLocaleString("en-US"));
    return {
      masked,
      /** "1,234,000" for lists. */
      plain,
      /** "1,234,000 đ" for heroes and big amounts. */
      withCurrency: (n: number) => (masked ? MASK : `${plain(n)} ${currency}`),
    };
  }, [masked, currency]);
}
