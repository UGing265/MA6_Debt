"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { GroupIcon } from "@/features/spending-groups/components/GroupIcon";
import { SpendingGroupPicker } from "@/features/spending-groups/components/SpendingGroupPicker";
import { canChangeGroup, canMarkAdjustment, useTransactionGroup } from "../../hooks/useTransactionGroup";
import type { HistoryDto } from "../../types/history";

interface GroupCardProps {
  transaction: HistoryDto;
  onUpdated: (tx: HistoryDto) => void;
}

/** Group of a transaction and the wallet adjustment switch. Editable in a locked month too. */
export const GroupCard: React.FC<GroupCardProps> = ({ transaction, onUpdated }) => {
  const { t } = useLanguage();
  const d = t.spendingGroups.detail;
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const { busy, setGroup, setAdjustment } = useTransactionGroup(transaction, onUpdated);
  const groupable = canChangeGroup(transaction);
  const markable = canMarkAdjustment(transaction);
  if (!groupable && !markable) return null;

  const adjustment = Boolean(transaction.isBalanceAdjustment);
  let name = t.spendingGroups.field.none;
  if (adjustment) name = d.adjustmentTitle;
  else if (transaction.spendingGroupName) name = transaction.spendingGroupName;

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        <p className="text-xs text-pencil-gray">{d.group}</p>
        <div className="flex flex-wrap items-center gap-3">
          <GroupIcon
            icon={transaction.spendingGroupIcon}
            color={transaction.spendingGroupColor}
            adjustment={adjustment}
          />
          <b className="min-w-0 flex-1 truncate text-base">{name}</b>
          {groupable && (
            <Button variant="outline" className="h-11" disabled={busy} onClick={() => setPickerOpen(true)}>
              {d.changeGroup}
            </Button>
          )}
        </div>
        {markable && (
          <button
            type="button"
            role="switch"
            aria-checked={adjustment}
            disabled={busy}
            onClick={() => void setAdjustment(!adjustment)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left font-semibold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            {d.markAdjustment}
            <span
              aria-hidden
              className={cn(
                "relative h-6 w-11 flex-none rounded-full transition-colors duration-200 motion-reduce:transition-none",
                "after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-200 after:content-[''] motion-reduce:after:transition-none",
                adjustment ? "bg-amber-ring after:translate-x-5" : "bg-[#D6D3C4]"
              )}
            />
          </button>
        )}
      </CardContent>
      {groupable && (
        <SpendingGroupPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          value={transaction.spendingGroupId ?? null}
          onSelect={(id) => {
            setPickerOpen(false);
            void setGroup(id);
          }}
        />
      )}
    </Card>
  );
};
