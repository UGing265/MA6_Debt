"use client";

import { useCallback, useEffect, useState } from "react";
import { BigAmount } from "@/components/mobile/BigAmount";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { Keypad } from "@/components/mobile/Keypad";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileEmptyText, MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileSearchField } from "@/components/mobile/MobileSearchField";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { usePhysicalKeypad } from "@/hooks/usePhysicalKeypad";
import { getDebtPartners } from "@/features/debt/api/debtPartners";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { PayerMode, type HistoryDto } from "@/features/history/types/history";
import { applyKeypadKey } from "@/lib/utils/keypadValue";
import { foldText } from "@/lib/utils/foldText";
import type { DebtDraft } from "./useMobileTransaction";

const MAX_AMOUNT = 999_999_999_999;

interface MobileDebtInfoSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: HistoryDto;
  busy: boolean;
  onSave: (draft: DebtDraft) => Promise<boolean>;
}

interface PartnerPickerProps {
  partners: DebtPartner[];
  query: string;
  onQuery: (value: string) => void;
  selectedId: string;
  onSelect: (id: string) => void;
}

function PartnerPicker({ partners, query, onQuery, selectedId, onSelect }: PartnerPickerProps) {
  const { t } = useLanguage();
  return (
    <>
      <MobileSearchField value={query} onChange={onQuery} label={t.mobile.common.search} placeholder={t.mobile.common.search} />
      {partners.length === 0 ? (
        <MobileEmptyText>{t.mobile.common.noMatch}</MobileEmptyText>
      ) : (
        <MobileGroup>
          {partners.map((p) => (
            <MobileListRow
              key={p.id}
              variant="slim"
              avatar={p.name.charAt(0).toUpperCase()}
              title={p.name}
              selected={p.id === selectedId}
              onClick={() => onSelect(p.id)}
            />
          ))}
        </MobileGroup>
      )}
    </>
  );
}

export function MobileDebtInfoSheet({ open, onOpenChange, transaction, busy, onSave }: MobileDebtInfoSheetProps) {
  const { t } = useLanguage();
  const [partners, setPartners] = useState<DebtPartner[]>([]);
  const [partnerId, setPartnerId] = useState("");
  const [mode, setMode] = useState<"theyOwe" | "iOwe">("theyOwe");
  const [amount, setAmount] = useState(0);
  const [fresh, setFresh] = useState(true);
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const [wasOpen, setWasOpen] = useState(false);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPartnerId(transaction.partnerId ?? "");
      setMode(transaction.payerMode === PayerMode.PartnerTra ? "iOwe" : "theyOwe");
      setAmount(transaction.debtAmount ?? 0);
      setFresh(true);
      setPicking(false);
      setQuery("");
    }
  }

  useEffect(() => {
    if (open) getDebtPartners().then(setPartners).catch(() => setPartners([]));
  }, [open]);

  const onKey = useCallback((key: string) => {
    setAmount((v) => applyKeypadKey(v, key, { fresh, max: MAX_AMOUNT }));
    setFresh(false);
  }, [fresh]);
  usePhysicalKeypad(open && !picking, onKey);

  const s = t.mobile.txSheet;
  const partnerName = partners.find((p) => p.id === partnerId)?.name ?? transaction.partnerName ?? t.mobile.common.unknown;
  const chosenName = partnerId ? partnerName : undefined;
  const matches = partners.filter((p) => foldText(p.name).includes(foldText(query.trim())));

  const sheetTitle = picking ? t.mobile.tx.partner : s.debtTitle;
  const footer = picking ? undefined : (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        const payerMode = mode === "iOwe" ? PayerMode.PartnerTra : PayerMode.ToiTra;
        if (await onSave({ partnerId, payerMode, debtAmount: amount })) onOpenChange(false);
      }}
      className="h-[52px] w-full cursor-pointer rounded-2xl bg-note-yellow text-base font-bold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber-ink"
    >
      {busy ? t.mobile.common.saving : t.mobile.common.save}
    </button>
  );

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={sheetTitle} footer={footer}>
      {picking ? (
        <PartnerPicker
          partners={matches}
          query={query}
          onQuery={setQuery}
          selectedId={partnerId}
          onSelect={(id) => {
            setPartnerId(id);
            setPicking(false);
          }}
        />
      ) : (
        <>
          <MobileChips
            variant="seg"
            label={t.mobile.tx.whoPaid}
            options={[
              { value: "theyOwe", label: s.theyOwe },
              { value: "iOwe", label: s.iOwe },
            ]}
            value={mode}
            onChange={setMode}
          />
          <div className="my-3">
            <MobileGroup>
              <MobileValueRow
                label={t.mobile.tx.partner}
                value={chosenName ?? t.mobile.common.chooseOne}
                avatar={chosenName?.charAt(0).toUpperCase()}
                onClick={() => setPicking(true)}
              />
            </MobileGroup>
          </div>
          <BigAmount
            size="md"
            value={amount}
            active
            tone="neutral"
            currencyLabel={t.mobile.common.currency}
            ariaLabel={t.mobile.tx.debtAmount}
          />
          <Keypad onKey={onKey} deleteLabel={t.mobile.common.deleteDigit} />
        </>
      )}
    </BottomSheet>
  );
}
