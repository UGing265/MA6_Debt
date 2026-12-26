"use client";

import { useState } from "react";
import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileSwitchRow } from "@/components/mobile/MobileSwitchRow";
import { useLanguage } from "@/context/LanguageContext";
import { canChangeGroup, canMarkAdjustment, useTransactionGroup } from "@/features/history/hooks/useTransactionGroup";
import type { HistoryDto } from "@/features/history/types/history";
import { SpendingGroupPicker } from "@/features/spending-groups/components/SpendingGroupPicker";
import { GroupGlyph } from "@/features/spending-groups/components/GroupGlyph";

interface MobileGroupRowsProps {
  transaction: HistoryDto;
  onUpdated: (tx: HistoryDto) => void;
}

/** Group row and wallet adjustment switch of the mobile detail. Editable in a locked month too. */
export function MobileGroupRows({ transaction, onUpdated }: MobileGroupRowsProps) {
  const { t } = useLanguage();
  const d = t.spendingGroups.detail;
  const [open, setOpen] = useState(false);
  const { busy, setGroup, setAdjustment } = useTransactionGroup(transaction, onUpdated);
  const groupable = canChangeGroup(transaction);
  const markable = canMarkAdjustment(transaction);
  if (!groupable && !markable) return null;

  const adjustment = Boolean(transaction.isBalanceAdjustment);
  let name = t.spendingGroups.field.none;
  if (adjustment) name = d.adjustmentTitle;
  else if (transaction.spendingGroupName) name = transaction.spendingGroupName;


  return (
    <MobileGroup>
      {groupable ? (
        <MobileListRow
          variant="plain"
          avatar={<GroupGlyph icon={transaction.spendingGroupIcon} />}
          title={name}
          sub={d.changeGroup}
          chevron
          onClick={busy ? undefined : () => setOpen(true)}
        />
      ) : (
        <MobileListRow
          variant="plain"
          avatar={<GroupGlyph adjustment />}
          title={name}
          sub={d.group}
        />
      )}
      {markable && (
        <MobileSwitchRow label={d.markAdjustment} checked={adjustment} disabled={busy} onChange={(on) => void setAdjustment(on)} />
      )}
      {groupable && (
        <SpendingGroupPicker
          open={open}
          onOpenChange={setOpen}
          value={transaction.spendingGroupId ?? null}
          onSelect={(id) => {
            setOpen(false);
            void setGroup(id);
          }}
        />
      )}
    </MobileGroup>
  );
}
