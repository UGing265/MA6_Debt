"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { changeTransactionGroup, setTransactionAdjustment } from "@/features/spending-groups/api/spendingGroups";
import { triggerWalletsRefresh } from "@/features/wallet/hooks/useWallets";
import { getHistoryItem, triggerHistoryRefresh } from "../api/history";
import type { HistoryDto } from "../types/history";

/** Money leaves the wallet and it is not a transfer. */
export const canChangeGroup = (tx: HistoryDto) => tx.amount < 0 && tx.transferId == null && !tx.isBalanceAdjustment;

export const canMarkAdjustment = (tx: HistoryDto) => tx.partnerId == null && tx.transferId == null;

/** Group and wallet adjustment writes of one transaction. Both work in a locked month. */
export function useTransactionGroup(tx: HistoryDto | null, onUpdated: (tx: HistoryDto) => void) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const apply = useCallback(
    async (call: (id: string) => Promise<unknown>, message: string) => {
      if (!tx) return;
      setBusy(true);
      try {
        await call(tx.id);
        onUpdated(await getHistoryItem(tx.id));
        triggerHistoryRefresh();
        triggerWalletsRefresh();
        toast.success(message);
      } catch (e) {
        toast.error(parseErrorResponse(e).general || t.spendingGroups.saveFailed);
      } finally {
        setBusy(false);
      }
    },
    [tx, onUpdated, t.spendingGroups.saveFailed]
  );

  const setGroup = useCallback(
    (groupId: string | null) => apply((id) => changeTransactionGroup(id, groupId), t.spendingGroups.detail.groupChanged),
    [apply, t.spendingGroups.detail.groupChanged]
  );

  const setAdjustment = useCallback(
    (on: boolean) => apply((id) => setTransactionAdjustment(id, on), t.spendingGroups.detail.adjustmentSaved),
    [apply, t.spendingGroups.detail.adjustmentSaved]
  );

  return { busy, setGroup, setAdjustment };
}
