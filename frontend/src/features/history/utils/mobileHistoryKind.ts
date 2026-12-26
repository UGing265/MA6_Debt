import { TransferDirection, type HistoryDto } from "../types/history";
import { getHistoryAmountDisplay } from "./historyAmount";
import { isRepayNote } from "./historyKind";

/** Row kind used by the mobile history screens (matches the mockup filter chips). */
export type MobileHistoryKind = "out" | "in" | "debt" | "repay" | "move";

export type MobileHistorySub =
  | { type: "move"; from: string | null; to: string | null }
  | { type: "partner"; partner: string; wallet: string | null }
  | { type: "wallet"; wallet: string | null; parent: string | null };

export interface MobileHistoryDisplay {
  /** Absolute amount to show (the debt total when the wallet is unchanged). */
  amount: number;
  sign: "+" | "-" | "";
  tone: "danger" | "success" | undefined;
  walletUnchanged: boolean;
  sub: MobileHistorySub;
}

export const getMobileHistoryKind = (item: HistoryDto): MobileHistoryKind => {
  if (item.transferId) return "move";
  if (isRepayNote(item.note)) return "repay";
  if (item.payerMode != null && item.partnerId) return "debt";
  return item.amount > 0 ? "in" : "out";
};

const getSub = (item: HistoryDto): MobileHistorySub => {
  if (item.transferId) {
    return {
      type: "move",
      from: item.transferFromWalletName ?? null,
      to: item.transferToWalletName ?? null,
    };
  }
  if (item.partnerId && item.partnerName) {
    return { type: "partner", partner: item.partnerName, wallet: item.walletName ?? null };
  }
  return { type: "wallet", wallet: item.walletName ?? null, parent: item.parentWalletName ?? null };
};

export const getMobileHistoryDisplay = (item: HistoryDto): MobileHistoryDisplay => {
  const { amount, isWalletUnchanged } = getHistoryAmountDisplay(item);
  const sub = getSub(item);

  if (item.transferId != null) {
    const incoming = item.transferDirection === TransferDirection.Incoming;
    return {
      amount,
      sign: incoming ? "+" : "-",
      tone: incoming ? "success" : "danger",
      walletUnchanged: false,
      sub,
    };
  }

  if (isWalletUnchanged) {
    return { amount, sign: "", tone: undefined, walletUnchanged: true, sub };
  }

  const positive = (item.amount ?? 0) >= 0;
  const signedTone = positive ? "success" : "danger";
  return {
    amount,
    sign: positive ? "+" : "-",
    tone: item.isBalanceAdjustment ? undefined : signedTone,
    walletUnchanged: false,
    sub,
  };
};
