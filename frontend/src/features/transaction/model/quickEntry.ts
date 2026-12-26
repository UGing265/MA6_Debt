import { applyKeypadKey } from "@/lib/utils/keypadValue";
import { withRepayMarker } from "@/features/history/utils/historyKind";
import {
  AdjustmentDirection,
  PayerMode,
  type CashAdjustmentRequest,
  type QuickDeductRequest,
} from "../types/transaction";

export type QuickEntryMode = "out" | "in" | "debt" | "move" | "repay";
export type QuickEntrySplit = "half" | "all" | "custom";
export type QuickEntryFocus = "amount" | "debt";

export const QUICK_ENTRY_MAX = 99_999_999_999;

export interface QuickEntryState {
  mode: QuickEntryMode;
  amount: number;
  customDebt: number;
  focus: QuickEntryFocus;
  /** Next digit replaces the focused value instead of appending. */
  fresh: boolean;
  walletId: string;
  toWalletId: string;
  partnerId: string;
  iPaid: boolean;
  split: QuickEntrySplit;
  memo: string;
  /** Optional spending group; only sent when money leaves the wallet, see `showsGroupField`. */
  groupId: string | null;
}

export interface QuickEntryRequestInput {
  mode: QuickEntryMode;
  walletId?: string;
  partnerId?: string;
  amount?: number;
}

export interface QuickEntryContext {
  /** Signed balance of the chosen partner: + they owe me, - I owe them. */
  partnerBalance?: number;
}

export type QuickEntryIssue =
  | "amountZero"
  | "sameWallet"
  | "noToWallet"
  | "overOutstanding"
  | "debtOverTotal"
  | "debtZero"
  | "noWallet"
  | "noPartner";

export type QuickEntryApiRequest =
  | { kind: "adjustment"; body: CashAdjustmentRequest }
  | { kind: "quickDeduct"; body: QuickDeductRequest }
  | {
      kind: "transfer";
      body: { fromWalletId: string; toWalletId: string; amount: number; note?: string };
    };

export function createQuickEntryState(
  req: QuickEntryRequestInput,
  defaults: { walletId: string; partnerId: string }
): QuickEntryState {
  return {
    mode: req.mode,
    amount: req.amount ?? 0,
    customDebt: 0,
    focus: "amount",
    fresh: req.amount !== undefined,
    walletId: req.walletId ?? defaults.walletId,
    toWalletId: "",
    partnerId: req.partnerId ?? defaults.partnerId,
    iPaid: true,
    split: "half",
    memo: "",
    groupId: null,
  };
}

/** Tapping a mode cell: an unselected cell selects it, the selected cell flips its two options. */
export function flipCell(state: QuickEntryState, cell: "money" | "debt"): QuickEntryState {
  const base = { ...state, focus: "amount" as const };
  if (cell === "money") return { ...base, mode: state.mode === "out" ? "in" : "out" };
  if (state.mode === "debt") return { ...base, iPaid: !state.iPaid };
  return { ...base, mode: "debt" };
}

export function debtOf(state: QuickEntryState): number {
  if (state.split === "all") return state.amount;
  if (state.split === "half") return Math.round(state.amount / 2);
  return state.customDebt;
}

export function chooseSplit(state: QuickEntryState, split: QuickEntrySplit): QuickEntryState {
  if (split !== "custom") return { ...state, split, focus: "amount" };
  if (state.split === "custom") return { ...state, focus: "debt" };
  return { ...state, split, customDebt: debtOf(state), fresh: true, focus: "debt" };
}

export function pressKey(state: QuickEntryState, key: string): QuickEntryState {
  const field = state.focus === "debt" ? "customDebt" : "amount";
  const next = applyKeypadKey(state[field], key, { fresh: state.fresh, max: QUICK_ENTRY_MAX });
  return { ...state, [field]: next, fresh: false };
}

/** Money leaves the wallet as spending: plain spend, or a split I paid. */
export const showsGroupField = (state: QuickEntryState) =>
  state.mode === "out" || (state.mode === "debt" && state.iPaid);

/** Sign shown before the amount; undefined when the wallet does not change. */
export function amountSign(state: QuickEntryState, ctx: QuickEntryContext): "+" | "-" | undefined {
  if (state.mode === "move" || (state.mode === "debt" && !state.iPaid)) return undefined;
  // Repay where the partner pays me back (PartnerTra + isRepayment) adds the money to the wallet.
  if (state.mode === "repay" && (ctx.partnerBalance ?? 0) > 0) return "+";
  return state.mode === "in" ? "+" : "-";
}

function validateMove(
  state: QuickEntryState,
  eligibleWalletIds?: string[]
): QuickEntryIssue | null {
  if (!state.toWalletId || (eligibleWalletIds && !eligibleWalletIds.includes(state.toWalletId))) return "noToWallet";
  return state.toWalletId === state.walletId ? "sameWallet" : null;
}

function validatePartnerMode(state: QuickEntryState, ctx: QuickEntryContext): QuickEntryIssue | null {
  if (!state.partnerId) return "noPartner";
  if (state.mode === "repay") return state.amount > Math.abs(ctx.partnerBalance ?? 0) ? "overOutstanding" : null;
  const debt = debtOf(state);
  if (debt <= 0) return "debtZero";
  return debt > state.amount ? "debtOverTotal" : null;
}

export function validateQuickEntry(
  state: QuickEntryState,
  ctx: QuickEntryContext,
  eligibleWalletIds?: string[]
): QuickEntryIssue | null {
  if (state.amount <= 0) return "amountZero";
  if (!state.walletId) return "noWallet";
  if (state.mode === "move") return validateMove(state, eligibleWalletIds);
  if (state.mode === "debt" || state.mode === "repay") return validatePartnerMode(state, ctx);
  return null;
}

export function buildQuickEntryRequest(
  state: QuickEntryState,
  ctx: QuickEntryContext
): QuickEntryApiRequest {
  const { mode, walletId, partnerId, amount } = state;
  const note = state.memo.trim() || undefined;
  const spendingGroupId = (showsGroupField(state) && state.groupId) || undefined;
  if (mode === "out" || mode === "in") {
    const direction = mode === "out" ? AdjustmentDirection.Debit : AdjustmentDirection.Credit;
    return { kind: "adjustment", body: { walletId, direction, amount, note, spendingGroupId } };
  }
  if (mode === "move") {
    return {
      kind: "transfer",
      body: { fromWalletId: walletId, toWalletId: state.toWalletId, amount, note },
    };
  }
  if (mode === "debt") {
    const payerMode = state.iPaid ? PayerMode.ToiTra : PayerMode.PartnerTra;
    return {
      kind: "quickDeduct",
      body: { walletId, partnerId, payerMode, total: amount, debtAmount: debtOf(state), note, spendingGroupId },
    };
  }
  // repay: same payload as the desktop PartnerRepaymentDialog
  const payerMode = (ctx.partnerBalance ?? 0) > 0 ? PayerMode.PartnerTra : PayerMode.ToiTra;
  return {
    kind: "quickDeduct",
    body: {
      walletId,
      partnerId,
      payerMode,
      total: amount,
      debtAmount: amount,
      isRepayment: true,
      note: withRepayMarker(state.memo),
    },
  };
}
