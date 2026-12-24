"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import type { HistoryDto } from "@/features/history/types/history";
import { stripRepayMarker } from "@/features/history/utils/historyKind";
import { getMobileHistoryDisplay } from "@/features/history/utils/mobileHistoryKind";

interface MobileEditTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: HistoryDto;
  busy: boolean;
  /** Same arguments as the desktop edit dialog: note text and a `datetime-local` value. */
  onSave: (note: string, dateLocal: string) => Promise<boolean>;
}

// Same local-time string the desktop dialog feeds a datetime-local input.
const toInputValue = (dateStr: string) => {
  const d = new Date(dateStr);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function MobileEditTransactionSheet({ open, onOpenChange, transaction, busy, onSave }: MobileEditTransactionSheetProps) {
  const { t, dateLocale } = useLanguage();
  const { withCurrency } = useMobileAmount();
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [wasOpen, setWasOpen] = useState(false);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setNote(stripRepayMarker(transaction.note));
      setDate(toInputValue(transaction.transactionDate));
    }
  }

  const display = getMobileHistoryDisplay(transaction);
  const tone = { danger: "text-support-red", success: "text-money-green", none: "" }[display.tone ?? "none"];
  const parsed = date ? new Date(date) : null;
  const dateText = parsed && !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleString(dateLocale, { dateStyle: "medium", timeStyle: "short" })
    : "-";

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t.mobile.txSheet.editTitle}
      footer={
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (await onSave(note.trim(), date)) onOpenChange(false);
          }}
          className="h-[52px] w-full cursor-pointer rounded-2xl bg-note-yellow text-base font-bold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {busy ? t.mobile.common.saving : t.mobile.common.save}
        </button>
      }
    >
      <p className={`pb-3 text-center text-3xl font-bold tabular-nums ${tone}`}>
        {display.sign}
        {withCurrency(display.amount)}
      </p>
      <MobileTextField label={t.mobile.tx.note} value={note} onChange={setNote} maxLength={500} />
      <div className="relative mb-2">
        <MobileGroup>
          <MobileValueRow label={t.mobile.tx.date} value={dateText} />
        </MobileGroup>
        <input
          type="datetime-local"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker();
            } catch {
              // the native control opens on its own
            }
          }}
          aria-label={t.mobile.tx.date}
          className="absolute inset-0 mb-2 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      <p className="px-1 text-sm text-pencil-gray">{t.mobile.txSheet.amountHint}</p>
    </BottomSheet>
  );
}
