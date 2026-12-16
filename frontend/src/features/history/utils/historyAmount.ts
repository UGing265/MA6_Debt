import { HistoryDto, PayerMode } from "../types/history";

type HistoryAmountInput = Pick<HistoryDto, "amount" | "payerMode" | "totalAmount">;

export interface HistoryAmountDisplay {
  amount: number;
  isWalletUnchanged: boolean;
}

export const getHistoryAmountDisplay = (item: HistoryAmountInput): HistoryAmountDisplay => {
  const rawAmount = item.amount ?? 0;

  if (item.payerMode === PayerMode.PartnerTra && rawAmount === 0) {
    return {
      amount: Math.abs(item.totalAmount ?? 0),
      isWalletUnchanged: true,
    };
  }

  return {
    amount: Math.abs(rawAmount),
    isWalletUnchanged: false,
  };
};
