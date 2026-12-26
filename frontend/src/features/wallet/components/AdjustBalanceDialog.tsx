"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/context/LanguageContext";
import { ADJUST_PILL_CLASS, ADJUST_TONES, useAdjustBalance } from "@/features/wallet/hooks/useAdjustBalance";
import type { Wallet } from "@/features/wallet/types/wallet";
import { cn, formatVnd } from "@/lib/utils";

interface Props {
  wallet: Wallet | null;
  onClose: () => void;
}

function Body({ wallet, onClose }: { wallet: Wallet; onClose: () => void }) {
  const { t } = useLanguage();
  const q = t.spendingGroups.walletAdjust;
  const { text, setText, pill, tone, canSave, saving, save } = useAdjustBalance(wallet, (n) => formatVnd(n, true), onClose);
  const Icon = ADJUST_TONES[tone].Icon;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <label className="block space-y-1.5">
        <span className="text-sm text-pencil-gray">{q.realBalance}</span>
        <Input
          autoFocus
          value={text}
          inputMode="numeric"
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
          placeholder="0"
          className="h-14 text-right text-3xl font-bold md:text-3xl"
          data-testid="adjust-balance-input"
        />
      </label>
      <div className="h-8">
        {pill && (
          <span data-testid="adjust-balance-diff" data-tone={tone} className={cn(ADJUST_PILL_CLASS, ADJUST_TONES[tone].className)}>
            <Icon className="size-4 flex-none" aria-hidden />
            {pill}
          </span>
        )}
      </div>
      <Button
        type="submit"
        disabled={!canSave}
        className="w-full bg-note-yellow font-semibold text-ink-black hover:bg-note-yellow/90"
      >
        {saving ? q.saving : q.save}
      </Button>
    </form>
  );
}

export function AdjustBalanceDialog({ wallet, onClose }: Props) {
  const { t } = useLanguage();
  const q = t.spendingGroups.walletAdjust;
  return (
    <Dialog open={!!wallet} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogClose onClose={onClose} />
        <DialogHeader>
          <DialogTitle>{q.title}</DialogTitle>
          <p className="text-sm text-pencil-gray">{wallet?.name}</p>
        </DialogHeader>
        {wallet && <Body wallet={wallet} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
