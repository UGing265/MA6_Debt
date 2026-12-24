import type { useLanguage } from "@/context/LanguageContext";
import type { QuickEntryIssue, QuickEntryState } from "@/features/transaction/model/quickEntry";

type Q = ReturnType<typeof useLanguage>["t"]["mobile"]["quick"];

interface HintInput {
  q: Q;
  state: QuickEntryState;
  issue: QuickEntryIssue | null;
  walletsLoading: boolean;
  childCount: number;
  partnersLoading: boolean;
  partnerCount: number;
}

/** Why Save is disabled. Missing wallets/partners are explained even before an amount is typed. */
export function quickEntryHint({ q, state, issue, walletsLoading, childCount, partnersLoading, partnerCount }: HintInput) {
  if (!walletsLoading && childCount === 0) return q.noWallets;
  if ((state.mode === "debt" || state.mode === "repay") && !partnersLoading && partnerCount === 0) return q.noPartners;
  const hints: Partial<Record<QuickEntryIssue, string | undefined>> = {
    sameWallet: q.hintSameWallet,
    noToWallet: state.amount > 0 ? q.hintChooseToWallet : undefined,
    overOutstanding: q.hintOverOutstanding,
    debtOverTotal: q.hintDebtOverTotal,
    debtZero: q.hintDebtZero,
  };
  return issue ? hints[issue] : undefined;
}
