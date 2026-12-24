"use client";

import { useState } from "react";
import { BigAmount } from "@/components/mobile/BigAmount";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { Keypad } from "@/components/mobile/Keypad";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { useLanguage } from "@/context/LanguageContext";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { usePartnerFormState } from "./usePartnerFormState";

interface MobilePartnerFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Partner to edit; null creates a new one. */
  partner: DebtPartner | null;
  onDelete?: (partner: DebtPartner) => void;
}

const SIGN = { theyOwe: "+", iOwe: "-" } as const;
const buttonBase = "h-[52px] w-full cursor-pointer rounded-2xl text-base font-bold focus-visible:outline-2 focus-visible:outline-amber-ink";

export function MobilePartnerFormSheet({ open, onOpenChange, partner, onDelete }: MobilePartnerFormSheetProps) {
  const { t } = useLanguage();
  const s = t.mobile.partnerSheet;
  const { createPartner, updatePartner } = useDebtPartners();
  const f = usePartnerFormState(open, partner);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const { balance } = f;
    setSaving(true);
    try {
      if (partner) await updatePartner(partner.id, { name: f.name.trim(), balance });
      else await createPartner({ name: f.name.trim(), balance });
      onOpenChange(false);
    } catch {
      // the hook already toasts the failure
    } finally {
      setSaving(false);
    }
  };

  const saveLabel = partner ? t.mobile.common.save : s.create;
  const disabled = saving || !f.name.trim();

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={partner ? s.editTitle : s.newTitle}
      footer={
        <div className="space-y-2">
          {f.keypad && <Keypad onKey={f.onKey} deleteLabel={t.mobile.common.deleteDigit} />}
          <button
            type="button"
            onClick={save}
            disabled={disabled}
            className={`${buttonBase} bg-note-yellow text-ink-black disabled:opacity-60`}
          >
            {saving ? t.mobile.common.saving : saveLabel}
          </button>
          {partner && (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onDelete?.(partner);
              }}
              className={`${buttonBase} bg-white text-support-red`}
            >
              {s.delete}
            </button>
          )}
        </div>
      }
    >
      <MobileTextField
        label={s.name}
        value={f.name}
        onChange={f.setName}
        placeholder={s.namePlaceholder}
        maxLength={100}
      />
      <div className="mb-2">
        <MobileChips
          variant="seg"
          value={f.side}
          onChange={f.setSide}
          options={[
            { value: "theyOwe", label: s.theyOwe },
            { value: "iOwe", label: s.iOwe },
          ]}
        />
      </div>
      <BigAmount
        size="md"
        value={f.amount}
        sign={f.amount === 0 ? undefined : SIGN[f.side]}
        tone={f.side === "iOwe" ? "danger" : "success"}
        active={f.keypad}
        bump={f.bump}
        currencyLabel={t.mobile.common.currency}
        ariaLabel={t.common.amount}
        onClick={() => f.setKeypad(true)}
      />
      <p className="text-center text-sm text-pencil-gray">{partner ? s.editHint : s.openingHint}</p>
    </BottomSheet>
  );
}
