"use client";

import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import type { Wallet } from "@/features/wallet/types/wallet";

interface MobileWalletGroupPickerProps {
  wallets: Wallet[];
  /** Wallet being edited, null when creating. */
  editing: Wallet | null;
  selectedId: string | null;
  onSelect: (parentId: string | null) => void;
}

/** A wallet that has children cannot be nested, so only "no group" is offered for it. */
export function MobileWalletGroupPicker({ wallets, editing, selectedId, onSelect }: MobileWalletGroupPickerProps) {
  const { t } = useLanguage();
  const hasChildren = editing ? wallets.some((w) => w.parentWalletId === editing.id) : false;
  const parents = hasChildren ? [] : wallets.filter((w) => !w.parentWalletId && w.id !== editing?.id);
  return (
    <MobileGroup>
      <MobileListRow
        variant="slim"
        title={t.mobile.walletSheet.noGroup}
        selected={selectedId === null}
        onClick={() => onSelect(null)}
      />
      {parents.map((p) => (
        <MobileListRow
          key={p.id}
          variant="slim"
          title={p.name}
          selected={selectedId === p.id}
          onClick={() => onSelect(p.id)}
        />
      ))}
    </MobileGroup>
  );
}
