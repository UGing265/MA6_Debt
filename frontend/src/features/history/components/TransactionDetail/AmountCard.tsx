"use client";

import React from "react";
import { Edit2, Trash2, ArrowLeftRight, Banknote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HistoryDto, TransferDirection } from "../../types/history";
import { getHistoryAmountDisplay } from "../../utils/historyAmount";
import { formatVnd } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";

interface AmountCardProps {
  transaction: HistoryDto;
  isLocked: boolean;
  lockReason: string;
  onEdit: () => void;
  onDelete: () => void;
  onAddDebt: () => void;
}

export const AmountCard: React.FC<AmountCardProps> = ({
  transaction,
  isLocked,
  lockReason,
  onEdit,
  onDelete,
  onAddDebt,
}) => {
  const { t } = useLanguage();
  const amount = transaction.amount ?? 0;
  const isTransfer = transaction.transferId != null;
  const direction = transaction.transferDirection ?? null;
  const { amount: absAmount, isWalletUnchanged } = getHistoryAmountDisplay(transaction);

  const incomingTransfer = isTransfer && direction === TransferDirection.Incoming;
  const outgoingTransfer = isTransfer && direction !== TransferDirection.Incoming;

  let sign = amount >= 0 ? "+" : "-";
  let amountColor = amount >= 0 ? "text-green-600" : "text-red-600";
  if (incomingTransfer) {
    sign = "+";
    amountColor = "text-green-600";
  } else if (outgoingTransfer) {
    sign = "-";
    amountColor = "text-red-600";
  } else if (isWalletUnchanged) {
    sign = "";
    amountColor = "text-pencil-gray";
  }

  if (transaction.isBalanceAdjustment) {
    amountColor = "text-ink-black";
  }

  let transferLabel = "";
  if (incomingTransfer) {
    transferLabel = t.history.page.row.transferIn;
  } else if (outgoingTransfer) {
    transferLabel = t.history.page.row.transferOut;
  }

  return (
    <Card className="border-note-yellow/30">
      <CardContent className="pt-6 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-pencil-gray">{t.history.page.detail.amount}</p>
            <p className={`text-4xl font-bold ${amountColor}`}>
              {sign}
              {formatVnd(absAmount)}
            </p>
            {isWalletUnchanged && (
              <span className="inline-flex items-center mt-2 px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-700">
                {t.history.page.walletUnchanged}
              </span>
            )}
            {isTransfer && (
              <span
                className={`inline-flex items-center mt-2 px-3 py-1 rounded-full text-sm ${
                  direction === TransferDirection.Incoming
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                <ArrowLeftRight className="h-4 w-4 mr-1" />
                {transferLabel}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {!isTransfer && (
              <Button
                className="bg-note-yellow text-ink-black hover:bg-note-yellow/90 border border-note-yellow"
                onClick={onAddDebt}
                disabled={isLocked}
                title={isLocked ? lockReason : transaction.partnerId ? t.history.page.detail.editDebtInfo : t.history.page.detail.addDebtInfo}
              >
                <Banknote className="h-4 w-4 mr-2" />
                {transaction.partnerId ? t.history.page.detail.editDebtInfo : t.history.page.detail.addDebtInfo}
              </Button>
            )}
            <Button
              className="bg-note-yellow text-ink-black hover:bg-note-yellow/90 border border-note-yellow"
              onClick={onEdit}
              disabled={isLocked}
              title={isLocked ? lockReason : t.history.page.detail.edit}
            >
              <Edit2 className="h-4 w-4 mr-2" />
              {t.history.page.detail.edit}
            </Button>
            <Button
              variant="destructive"
              onClick={onDelete}
              disabled={isLocked}
              title={isLocked ? lockReason : t.history.page.detail.delete}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {t.history.page.detail.delete}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
