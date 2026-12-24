"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { createTransfer } from "@/features/transfers/api/transfers";
import {
  notifyTransactionSubmitSuccess,
  useCashAdjustmentSubmit,
  useQuickDeductSubmit,
} from "@/features/transaction/hooks";
import type { QuickEntryApiRequest } from "@/features/transaction/model/quickEntry";
import { pushRecentPartner, pushRecentWallet } from "./quickEntryDefaults";

export interface QuickEntrySaveResult {
  ok: boolean;
  /** Debt summary from the server after a quick deduct, to show as toast description. */
  notificationMessage?: string;
}

export function useQuickEntrySave() {
  const { t } = useLanguage();
  const adjustment = useCashAdjustmentSubmit();
  const quickDeduct = useQuickDeductSubmit();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (request: QuickEntryApiRequest): Promise<QuickEntrySaveResult> => {
    if (isSaving) return { ok: false };
    setIsSaving(true);
    try {
      let notificationMessage: string | undefined;
      if (request.kind === "adjustment") {
        await adjustment.mutateAsync(request.body);
      } else if (request.kind === "quickDeduct") {
        const res = await quickDeduct.mutateAsync(request.body);
        notificationMessage = res.notification?.message || undefined;
      } else {
        await createTransfer(request.body);
        notifyTransactionSubmitSuccess();
        toast.success(t.mobile.quick.transferSaved);
      }
      const walletId = request.kind === "transfer" ? request.body.fromWalletId : request.body.walletId;
      if (walletId) pushRecentWallet(walletId);
      if (request.kind === "quickDeduct" && request.body.partnerId) {
        pushRecentPartner(request.body.partnerId);
      }
      return { ok: true, notificationMessage };
    } catch (error) {
      // Adjustment and quick deduct hooks already toast their own errors.
      if (request.kind === "transfer") {
        toast.error(parseErrorResponse(error).general || t.toast.failedToSubmitTransfer);
      }
      return { ok: false };
    } finally {
      setIsSaving(false);
    }
  };

  return { save, isSaving };
}
