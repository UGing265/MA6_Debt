"use client";

import { BigAmount } from "@/components/mobile/BigAmount";
import { Keypad } from "@/components/mobile/Keypad";
import { useLanguage } from "@/context/LanguageContext";
import { amountSign, showsGroupField, type QuickEntryContext, type QuickEntryState } from "@/features/transaction/model/quickEntry";
import { SpendingGroupField } from "@/features/spending-groups/components/SpendingGroupField";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import type { Wallet } from "@/features/wallet/types/wallet";
import { QuickEntryModeCells } from "./QuickEntryModeCells";
import { QuickEntryRows, type QuickEntryView } from "./QuickEntryRows";

interface QuickEntryFormProps {
  state: QuickEntryState;
  ctx: QuickEntryContext;
  wallet?: Wallet;
  toWallet?: Wallet;
  partner?: DebtPartner;
  hint?: string;
  flips: number;
  bump: number;
  fmt: (n: number) => string;
  onFlip: (cell: "money" | "debt") => void;
  onFocusAmount: () => void;
  onOpen: (view: QuickEntryView) => void;
  onSwap: () => void;
  onMemo: (memo: string) => void;
  onMemoFocus: (focused: boolean) => void;
  onGroup: (groupId: string | null) => void;
}

export function QuickEntryForm(props: QuickEntryFormProps) {
  const { t } = useLanguage();
  const { state, ctx } = props;
  const sign = amountSign(state, ctx);
  const solo = state.mode === "move" || state.mode === "repay";
  // Fills the tall sheet: spare room is shared by the amount (area capped at 144px) and the memo box (capped at 128px).
  return (
    <div className="flex min-h-full flex-col">
      {!solo && (
        <div className="sticky top-0 z-[1] -mx-4 bg-paper-cream px-4 pb-1.5">
          <QuickEntryModeCells state={state} flips={props.flips} onFlip={props.onFlip} />
        </div>
      )}
      <div className="flex max-h-36 flex-1 items-center justify-center py-4">
      <BigAmount
        value={state.amount}
        sign={sign}
        tone={sign === "+" ? "success" : "danger"}
        active={state.focus === "amount"}
        bump={props.bump}
        currencyLabel={t.mobile.common.currency}
        ariaLabel={t.mobile.quick.amount}
        onClick={props.onFocusAmount}
      />
      </div>
      <QuickEntryRows
        state={state}
        wallet={props.wallet}
        toWallet={props.toWallet}
        partner={props.partner}
        fmt={props.fmt}
        onOpen={props.onOpen}
        onSwap={props.onSwap}
      />
      {showsGroupField(state) && (
        <div className="mb-3">
          <SpendingGroupField value={state.groupId} onChange={props.onGroup} />
        </div>
      )}
      <textarea
        value={state.memo}
        onChange={(e) => props.onMemo(e.target.value)}
        onFocus={() => props.onMemoFocus(true)}
        onBlur={() => props.onMemoFocus(false)}
        // One-line note: Enter closes the keyboard instead of adding a line.
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.currentTarget.blur();
        }}
        maxLength={300}
        enterKeyHint="done"
        autoComplete="off"
        placeholder={t.mobile.quick.memoPlaceholder}
        aria-label={t.mobile.quick.memoLabel}
        className="max-h-32 min-h-20 w-full flex-1 resize-none rounded-2xl bg-white px-4 py-3 text-base font-semibold outline-none focus-visible:shadow-[inset_0_0_0_2px] focus-visible:shadow-amber-ring"
      />
      <div role="status" className="min-h-0 text-center text-sm font-semibold text-support-red empty:hidden">
        {props.hint && <p className="pt-2">{props.hint}</p>}
      </div>
    </div>
  );
}

interface QuickEntryFooterProps {
  showKeys: boolean;
  canSave: boolean;
  isSaving: boolean;
  onKey: (key: string) => void;
  onSave: () => void;
}

export function QuickEntryFooter({ showKeys, canSave, isSaving, onKey, onSave }: QuickEntryFooterProps) {
  const { t } = useLanguage();
  return (
    <>
      {showKeys && (
        <div className="-mx-4 pb-2">
          <Keypad onKey={onKey} deleteLabel={t.mobile.common.deleteDigit} />
        </div>
      )}
      <button
        type="button"
        disabled={!canSave || isSaving}
        onClick={onSave}
        className="h-14 w-full cursor-pointer rounded-[18px] bg-note-yellow text-lg font-bold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink [@media(max-height:700px)]:h-12"
      >
        {isSaving ? t.mobile.common.saving : t.mobile.common.save}
      </button>
    </>
  );
}
