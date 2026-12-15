"use client";

import React from "react";
import { Users } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { HistoryDto, PayerMode } from "../../types/history";
import { formatVnd } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";

interface DebtInfoCardProps {
  transaction: HistoryDto;
  isRepay: boolean;
}

export const DebtInfoCard: React.FC<DebtInfoCardProps> = ({ transaction, isRepay }) => {
  const { t } = useLanguage();

  if (!transaction.partnerId) return null;

  const detail = t.history.page.detail;
  const partnerName = transaction.partnerName ?? detail.unknown;
  const payerMode = transaction.payerMode ?? null;

  let headlineLabel = "";
  if (payerMode === PayerMode.ToiTra) {
    headlineLabel = isRepay ? detail.youRepaidDebtTo : detail.partnerOwesYou;
  } else if (payerMode === PayerMode.PartnerTra) {
    headlineLabel = isRepay ? detail.partnerRepaidDebtToYou : detail.youOwePartner;
  }

  let debtLabel = "";
  if (isRepay) {
    debtLabel = detail.amountRepaid;
  } else if (payerMode === PayerMode.ToiTra) {
    debtLabel = `${partnerName} ${detail.partnerOwesYou.toLowerCase()}`;
  } else {
    debtLabel = `${detail.youOwePartner} ${partnerName}`;
  }

  let actorLabel = detail.whoPaid;
  if (isRepay) {
    actorLabel = detail.whoRepaid;
  }
  const actorName = payerMode === PayerMode.ToiTra ? detail.you : partnerName;
  const totalLabel = isRepay ? t.common.total : detail.totalBill;
  const headlineColor = isRepay ? "text-emerald-700" : "text-purple-700";

  return (
    <Card className={`border-purple-200 ${isRepay ? "bg-emerald-50/30" : "bg-purple-50/30"}`}>
      <CardHeader className="pb-2">
        <CardTitle className={`text-lg flex items-center gap-2 ${headlineColor}`}>
          <Users className="h-5 w-5" />
          {isRepay ? detail.repayment : detail.debtInfo}
          {isRepay && (
            <span className="ml-auto text-xs bg-emerald-200 text-emerald-800 px-2 py-1 rounded-full">
              {detail.repaid}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`p-3 rounded-lg bg-white border ${isRepay ? "border-emerald-200" : "border-purple-200"}`}>
          {payerMode == null ? (
            <p className={`text-xl font-bold ${headlineColor}`}>{partnerName}</p>
          ) : (
            <div>
              <p className="text-xs text-pencil-gray mb-1">{headlineLabel}</p>
              <p className={`text-xl font-bold ${headlineColor}`}>{partnerName}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {transaction.totalAmount != null && (
            <div className="p-2 rounded-lg bg-white border border-gray-200">
              <p className="text-xs text-pencil-gray">{totalLabel}</p>
              <p className="text-lg font-bold text-ink-black">{formatVnd(transaction.totalAmount)}</p>
            </div>
          )}
          {transaction.debtAmount != null && transaction.debtAmount !== 0 ? (
            <div
              className={`p-2 rounded-lg ${
                isRepay ? "bg-emerald-100 border-emerald-200" : "bg-purple-100 border-purple-200"
              } border`}
            >
              <p className={`text-xs ${isRepay ? "text-emerald-600" : "text-purple-600"}`}>
                {debtLabel}
              </p>
              <p className={`text-lg font-bold ${headlineColor}`}>
                {formatVnd(transaction.debtAmount)}
              </p>
            </div>
          ) : (
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
              <p className="text-xs text-amber-600">{detail.debtAmount}</p>
              <p className="text-sm font-medium text-amber-700">{detail.notSet}</p>
            </div>
          )}
        </div>

        {payerMode != null && (
          <div className="text-sm">
            <span className="text-pencil-gray">{actorLabel}</span>
            <span className="font-semibold text-ink-black">{actorName}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
