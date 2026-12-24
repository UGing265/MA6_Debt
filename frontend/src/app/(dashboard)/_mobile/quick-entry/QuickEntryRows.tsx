"use client";

import { ArrowLeftRight, ChevronRight, Wallet as WalletIcon } from "lucide-react";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { debtOf, type QuickEntryState } from "@/features/transaction/model/quickEntry";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import type { Wallet } from "@/features/wallet/types/wallet";

export type QuickEntryView = "entry" | "pickWallet" | "pickToWallet" | "pickPartner" | "split";

type Dict = ReturnType<typeof useLanguage>["t"]["mobile"]["quick"];

/** "Nam nợ tôi" when I paid, "Tôi nợ Nam" when they paid. */
export function debtDirectionLabel(q: Dict, iPaid: boolean, name: string) {
  return (iPaid ? q.theyOweMe : q.iOweThem).replace("{name}", name);
}

interface WalletPickRowProps {
  label: string;
  wallet?: Wallet;
  balance: string;
  onClick: () => void;
}

function WalletPickRow({ label, wallet, balance, onClick }: WalletPickRowProps) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex min-h-[68px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left active:bg-note-yellow-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink"
    >
      <span className="grid size-10 flex-none place-items-center rounded-full bg-note-yellow-soft text-amber-ink">
        <WalletIcon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <small className="block text-sm text-pencil-gray">{label}</small>
        <b className="block truncate text-base">{wallet?.name ?? t.mobile.quick.chooseWallet}</b>
      </span>
      {wallet && <span className="text-base font-semibold text-pencil-gray tabular-nums">{balance}</span>}
      <ChevronRight className="-mr-1 size-5 flex-none text-neutral-gray-400" aria-hidden />
    </button>
  );
}

interface QuickEntryRowsProps {
  state: QuickEntryState;
  wallet?: Wallet;
  toWallet?: Wallet;
  partner?: DebtPartner;
  fmt: (n: number) => string;
  onOpen: (view: QuickEntryView) => void;
  onSwap: () => void;
}

export function QuickEntryRows({ state, wallet, toWallet, partner, fmt, onOpen, onSwap }: QuickEntryRowsProps) {
  const { t } = useLanguage();
  const q = t.mobile.quick;

  if (state.mode === "move") {
    return (
      <div className="relative mb-3 overflow-hidden rounded-[20px] bg-white">
        <WalletPickRow label={q.fromWallet} wallet={wallet} balance={wallet ? fmt(wallet.balance) : ""} onClick={() => onOpen("pickWallet")} />
        <div className="h-px bg-paper-line" />
        <WalletPickRow label={q.toWallet} wallet={toWallet} balance={toWallet ? fmt(toWallet.balance) : ""} onClick={() => onOpen("pickToWallet")} />
        <button
          type="button"
          onClick={onSwap}
          aria-label={q.swapWallets}
          className="absolute top-1/2 left-3.5 z-[1] grid size-11 -translate-y-1/2 cursor-pointer place-items-center focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          <span className="grid size-6 place-items-center rounded-full border border-paper-line bg-paper-cream text-pencil-gray">
            <ArrowLeftRight className="size-3.5 rotate-90" aria-hidden />
          </span>
        </button>
      </div>
    );
  }

  const splitName = { half: q.splitHalf, all: state.iPaid ? q.splitAllTheyOwe : q.splitAllIOwe, custom: q.splitCustom }[state.split];
  const partnerName = partner?.name ?? t.mobile.common.unknown;
  return (
    <div className="mb-3 overflow-hidden rounded-2xl bg-white">
      {state.mode === "debt" && (
        <>
          <MobileValueRow
            label={q.partner}
            value={partner ? partnerName : q.choosePartner}
            avatar={partner ? partnerName.charAt(0).toUpperCase() : undefined}
            onClick={() => onOpen("pickPartner")}
          />
          <MobileValueRow
            label={splitName.replace("{name}", partnerName)}
            value={
              <>
                <small className="text-sm font-semibold text-pencil-gray">
                  {debtDirectionLabel(q, state.iPaid, partnerName)}
                </small>
                {"\u00a0"}
                {fmt(debtOf(state))}
              </>
            }
            onClick={() => onOpen("split")}
          />
        </>
      )}
      <MobileValueRow
        label={q.wallet}
        value={wallet?.name ?? q.chooseWallet}
        onClick={() => onOpen("pickWallet")}
      />
    </div>
  );
}
