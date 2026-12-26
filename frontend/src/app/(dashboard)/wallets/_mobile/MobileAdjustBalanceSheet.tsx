"use client";

import { BottomSheet } from "@/components/mobile/BottomSheet";
import { useLanguage } from "@/context/LanguageContext";
import { ADJUST_PILL_CLASS, ADJUST_TONES, useAdjustBalance } from "@/features/wallet/hooks/useAdjustBalance";
import { cn } from "@/lib/utils";
import type { Wallet } from "@/features/wallet/types/wallet";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallet: Wallet | null;
}

function Body({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
  const { t } = useLanguage();
  const q = t.spendingGroups.walletAdjust;
  const currency = t.mobile.common.currency;
  const { text, setText, pill, tone, canSave, saving, save } = useAdjustBalance(
    wallet,
    (n) => `${n.toLocaleString("en-US")} ${currency}`,
    onClose
  );
  const Icon = ADJUST_TONES[tone].Icon;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <p className="text-center text-sm font-bold text-pencil-gray">{wallet.name}</p>
      <label className="mt-3 block">
        <span className="block px-1 pb-1.5 text-sm font-bold text-pencil-gray">{q.realBalance}</span>
        <input
          value={text}
          inputMode="numeric"
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
          placeholder="0"
          className="h-16 w-full rounded-2xl bg-white px-4 text-right text-3xl font-bold outline-none focus-visible:shadow-[inset_0_0_0_2px] focus-visible:shadow-amber-ring"
        />
      </label>
      <div className="mt-3 flex h-9 items-center justify-center">
        {pill && (
          <span data-testid="adjust-balance-diff" data-tone={tone} className={cn(ADJUST_PILL_CLASS, ADJUST_TONES[tone].className)}>
            <Icon className="size-4 flex-none" aria-hidden />
            {pill}
          </span>
        )}
      </div>
      <button
        type="submit"
        disabled={!canSave}
        className="mt-2 h-12 w-full cursor-pointer rounded-full bg-note-yellow font-bold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber-ink"
      >
        {saving ? q.saving : q.save}
      </button>
    </form>
  );
}

export function MobileAdjustBalanceSheet({ open, onOpenChange, wallet }: Props) {
  const { t } = useLanguage();
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={t.spendingGroups.walletAdjust.title}>
      {wallet && <Body wallet={wallet} onClose={() => onOpenChange(false)} />}
    </BottomSheet>
  );
}
