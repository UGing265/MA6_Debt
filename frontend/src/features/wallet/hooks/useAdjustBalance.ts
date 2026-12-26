"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { adjustWalletBalance } from "@/features/spending-groups/api/spendingGroups";
import { triggerHistoryRefresh } from "@/features/history/api/history";
import { formatNumericValue } from "@/lib/utils/numericInput";
import type { Wallet } from "../types/wallet";
import { triggerWalletsRefresh } from "./useWallets";

/** Keeps a leading minus and comma thousands; returns the formatted text. */
export const maskSignedAmount = (text: string): string => {
  const digits = text.replace(/\D/g, "").slice(0, 15);
  const sign = text.trim().startsWith("-") ? "-" : "";
  return sign + formatNumericValue(digits);
};

export type AdjustTone = "up" | "down" | "same";

/** Icon and colors of the difference pill. The one place both the web dialog and the phone sheet read. */
export const ADJUST_TONES = {
  up: { Icon: Plus, className: "bg-mint-soft text-money-green" },
  down: { Icon: Minus, className: "bg-support-red/10 text-red-700" },
  same: { Icon: Check, className: "bg-gray-100 text-pencil-gray" },
} as const;

export const ADJUST_PILL_CLASS = "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold tabular-nums";

/** Real balance input, diff pill and save for one wallet. Mount only while the sheet/dialog is open. */
export function useAdjustBalance(wallet: Wallet, format: (n: number) => string, onClose: () => void) {
  const { t } = useLanguage();
  const q = t.spendingGroups.walletAdjust;
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const digits = text.replace(/\D/g, "");
  const actual = digits ? Number(text.replace(/,/g, "")) : null;
  const diff = actual === null ? null : actual - (wallet.balance || 0);

  let pill: string | null = null;
  let tone: AdjustTone = "same";
  if (diff === 0) pill = q.exact;
  else if (diff !== null) {
    tone = diff < 0 ? "down" : "up";
    pill = (diff < 0 ? q.less : q.more).replace("{amount}", format(Math.abs(diff)));
  }

  const save = async () => {
    if (actual === null || !diff || saving) return;
    setSaving(true);
    try {
      await adjustWalletBalance(wallet.id, actual);
      triggerWalletsRefresh();
      triggerHistoryRefresh();
      toast.success(q.done);
      onClose();
    } catch (error) {
      toast.error(parseErrorResponse(error).general || q.failed);
    } finally {
      setSaving(false);
    }
  };

  return { text, setText: (v: string) => setText(maskSignedAmount(v)), pill, tone, canSave: !!diff && !saving, saving, save };
}
