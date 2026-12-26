"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { deleteHistoryItem, getHistoryItem, updateTransactionDebt } from "@/features/history/api/history";
import { PayerMode, type HistoryDto } from "@/features/history/types/history";
import { isRepayNote, withRepayMarker } from "@/features/history/utils/historyKind";

const extractError = (e: unknown): string => {
  if (typeof e === "string") return e;
  if (typeof e === "object" && e !== null) {
    const obj = e as Record<string, unknown>;
    if (typeof obj.general === "string" && obj.general.trim()) return obj.general;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
    const raw = obj.raw as Record<string, unknown> | undefined;
    if (typeof raw?.message === "string" && raw.message.trim()) return raw.message;
  }
  return "";
};

const isLockLike = (msg: string) => /lock|conflict|closed|settled/i.test(msg);

const totalOf = (tx: HistoryDto) => tx.totalAmount ?? Math.abs(tx.amount) ?? 0;

export interface DebtDraft {
  partnerId: string;
  payerMode: PayerMode;
  debtAmount: number;
}

/** Loads one transaction and runs the same edit / debt / delete calls as the desktop detail page. */
export function useMobileTransaction(id: string) {
  const { t } = useLanguage();
  const [transaction, setTransaction] = useState<HistoryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setTransaction(await getHistoryItem(id));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Runs a write; true on success. Lock-like failures reload the row and show the lock message. */
  const run = useCallback(
    async (action: () => Promise<void>, successMessage: string) => {
      if (!transaction || transaction.isLocked) return false;
      setBusy(true);
      try {
        await action();
        toast.success(successMessage);
        return true;
      } catch (e) {
        const msg = extractError(e);
        toast.error(isLockLike(msg) ? t.history.page.failedToLoad : msg || t.common.retry);
        if (isLockLike(msg)) await load();
        return false;
      } finally {
        setBusy(false);
      }
    },
    [transaction, load, t.history.page.failedToLoad, t.common.retry]
  );

  const saveEdit = useCallback(
    async (note: string, dateLocal: string) => {
      if (!transaction) return false;
      const ok = await run(async () => {
        await updateTransactionDebt(transaction.id, {
          partnerId: transaction.partnerId ?? undefined,
          payerMode: transaction.payerMode ?? PayerMode.ToiTra,
          total: totalOf(transaction),
          debtAmount: transaction.debtAmount ?? undefined,
          note: isRepayNote(transaction.note) ? withRepayMarker(note) : note || undefined,
          transactionDate: dateLocal ? new Date(dateLocal).toISOString() : transaction.transactionDate,
        });
      }, t.mobile.txSheet.updated);
      if (ok) await load();
      return ok;
    },
    [transaction, run, load, t.mobile.txSheet.updated]
  );

  const saveDebt = useCallback(
    async (draft: DebtDraft) => {
      if (!transaction) return false;
      const ok = await run(async () => {
        await updateTransactionDebt(transaction.id, {
          partnerId: draft.partnerId || undefined,
          payerMode: draft.payerMode,
          total: totalOf(transaction),
          debtAmount: draft.debtAmount > 0 ? draft.debtAmount : undefined,
          note: transaction.note ?? undefined,
          transactionDate: transaction.transactionDate,
        });
      }, t.mobile.txSheet.updated);
      if (ok) await load();
      return ok;
    },
    [transaction, run, load, t.mobile.txSheet.updated]
  );

  const remove = useCallback(
    async () => (transaction ? run(() => deleteHistoryItem(transaction.id), t.mobile.tx.deleted) : false),
    [transaction, run, t.mobile.tx.deleted]
  );

  return { transaction, setTransaction, loading, error, busy, reload: load, saveEdit, saveDebt, remove };
}
