"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Banknote, Lock, Trash2, X } from "lucide-react";
import { ActionSheet } from "@/components/mobile/ActionSheet";
import { MobileEmptyText, MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { PayerMode } from "@/features/history/types/history";
import { stripRepayMarker } from "@/features/history/utils/historyKind";
import { getMobileHistoryDisplay, getMobileHistoryKind } from "@/features/history/utils/mobileHistoryKind";
import { MobileGroupRows } from "./MobileGroupRows";
import { MobileDebtInfoSheet } from "./MobileDebtInfoSheet";
import { MobileEditTransactionSheet } from "./MobileEditTransactionSheet";
import { useMobileTransaction } from "./useMobileTransaction";

const button =
  "h-[52px] cursor-pointer rounded-2xl text-base font-bold disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-ink";

export function MobileTransactionDetailScreen() {
  const { t, dateLocale } = useLanguage();
  const { withCurrency } = useMobileAmount();
  const router = useRouter();
  const id = useParams().id as string;
  const tx = useMobileTransaction(id);
  const [editOpen, setEditOpen] = useState(false);
  const [debtOpen, setDebtOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const q = t.mobile.tx;

  const header = useMemo(() => ({ title: q.title, backHref: "/history" }), [q.title]);
  useMobileHeader(header);

  if (tx.loading && !tx.transaction) return <div className="h-40 animate-pulse rounded-3xl bg-white" />;
  if (tx.error && !tx.transaction) {
    return (
      <div className="px-5 py-10 text-center">
        <p className="mb-4 text-pencil-gray">{t.mobile.common.loadError}</p>
        <button type="button" onClick={tx.reload} className={`${button} bg-note-yellow px-6`}>
          {t.mobile.common.retry}
        </button>
      </div>
    );
  }
  if (!tx.transaction) return <MobileEmptyText>{q.notFound}</MobileEmptyText>;

  const item = tx.transaction;
  const locked = Boolean(item.isLocked);
  const isTransfer = item.transferId != null;
  const kind = getMobileHistoryKind(item);
  const display = getMobileHistoryDisplay(item);
  const h = t.mobile.history;
  const kindLabel = { out: h.kindOut, in: h.kindIn, debt: h.kindDebt, repay: h.kindRepay, move: h.kindMove }[kind];
  const title = item.isBalanceAdjustment ? t.spendingGroups.detail.adjustmentTitle : stripRepayMarker(item.note) || kindLabel;
  const toneClass = { danger: "text-support-red", success: "text-money-green", none: "" }[display.tone ?? "none"];
  const fmtDate = (value: string) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString(dateLocale, { dateStyle: "medium", timeStyle: "short" });
  };
  const unknown = t.mobile.common.unknown;
  const payerLabels = t.dashboard.page.recentPayerMode;
  const payerLabel = item.payerMode === PayerMode.PartnerTra ? payerLabels.partnerPaid : payerLabels.iPaid;
  const payer = item.partnerId && item.payerMode != null ? payerLabel : null;
  const note = stripRepayMarker(item.note);

  return (
    <div>
      <div className="px-2 py-4 text-center">
        <p className="truncate text-[17px] font-semibold">{title}</p>
        <div className={`text-4xl font-bold tabular-nums ${toneClass}`}>
          {display.sign}
          {withCurrency(display.amount)}
        </div>
        {display.walletUnchanged && <p className="mt-1 text-sm font-semibold text-pencil-gray">{h.walletUnchanged}</p>}
        {locked && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-pencil-gray">
            <Lock className="size-4" aria-hidden />
            {q.lockedNote}
          </p>
        )}
      </div>

      <MobileGroup>
        {!item.isBalanceAdjustment && <MobileValueRow label={q.kind} value={kindLabel} />}
        <MobileValueRow label={q.date} value={fmtDate(item.transactionDate)} />
        <MobileValueRow label={q.created} value={fmtDate(item.createdAt)} />
        {isTransfer ? (
          <>
            <MobileValueRow label={q.fromWallet} value={item.transferFromWalletName ?? unknown} />
            <MobileValueRow label={q.toWallet} value={item.transferToWalletName ?? unknown} />
          </>
        ) : (
          <MobileValueRow label={q.wallet} value={item.walletName ?? unknown} sub={item.parentWalletName ?? undefined} />
        )}
        {item.partnerId && <MobileValueRow label={q.partner} value={item.partnerName ?? unknown} avatar={item.partnerName?.charAt(0).toUpperCase()} />}
        {payer && <MobileValueRow label={q.whoPaid} value={payer} />}
        {item.totalAmount != null && <MobileValueRow label={q.total} value={withCurrency(item.totalAmount)} />}
        {item.partnerId && <MobileValueRow label={q.debtAmount} value={withCurrency(item.debtAmount ?? 0)} />}
      </MobileGroup>

      {note && (
        <MobileGroup>
          <div className="px-3.5 py-3">
            <span className="block text-base font-semibold text-pencil-gray">{q.note}</span>
            <p className="mt-1 text-base font-semibold break-words whitespace-pre-wrap">{note}</p>
          </div>
        </MobileGroup>
      )}

      <MobileGroupRows transaction={item} onUpdated={tx.setTransaction} />

      {!isTransfer && (
        <MobileGroup>
          <MobileListRow
            variant="plain"
            avatar={<Banknote />}
            title={item.partnerId ? q.editDebt : q.addDebt}
            chevron={!locked}
            onClick={locked ? undefined : () => setDebtOpen(true)}
          />
        </MobileGroup>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button type="button" disabled={locked} onClick={() => setEditOpen(true)} className={`${button} bg-note-yellow`}>
          {t.mobile.common.edit}
        </button>
        <button type="button" disabled={locked} onClick={() => setDeleteOpen(true)} className={`${button} bg-white text-support-red`}>
          {t.mobile.common.delete}
        </button>
      </div>

      <MobileEditTransactionSheet open={editOpen} onOpenChange={setEditOpen} transaction={item} busy={tx.busy} onSave={tx.saveEdit} />
      {!isTransfer && <MobileDebtInfoSheet open={debtOpen} onOpenChange={setDebtOpen} transaction={item} busy={tx.busy} onSave={tx.saveDebt} />}
      <ActionSheet
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={q.deleteTitle}
        sub={q.deleteSub}
        items={[
          {
            key: "delete",
            icon: <Trash2 />,
            label: t.mobile.common.delete,
            tone: "danger",
            onSelect: () => {
              tx.remove().then((ok) => ok && router.replace("/history"));
            },
          },
          { key: "cancel", icon: <X />, label: t.mobile.common.cancel, onSelect: () => {} },
        ]}
      />
    </div>
  );
}
