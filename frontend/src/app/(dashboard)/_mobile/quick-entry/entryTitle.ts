import type { useLanguage } from "@/context/LanguageContext";
import type { QuickEntryState } from "@/features/transaction/model/quickEntry";

export function entryTitle(
  state: QuickEntryState,
  name: string,
  balance: number,
  q: ReturnType<typeof useLanguage>["t"]["mobile"]["quick"]
) {
  if (state.mode === "move") return q.transferTitle;
  if (state.mode !== "repay") return undefined;
  return (balance > 0 ? q.repayTheyPay : q.repayIPay).replace("{name}", name);
}
