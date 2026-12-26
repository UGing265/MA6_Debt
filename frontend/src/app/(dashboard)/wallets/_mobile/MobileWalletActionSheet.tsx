"use client";

import { ArrowLeftRight, Pencil, Scale, Plus, Star, StarOff, Trash2 } from "lucide-react";
import { ActionSheet, type ActionSheetItem } from "@/components/mobile/ActionSheet";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileChrome } from "@/context/MobileChromeContext";
import type { Wallet } from "@/features/wallet/types/wallet";

interface WalletActionHandlers {
  onToggleDefault: (wallet: Wallet, makeDefault: boolean) => void;
  onEdit: (wallet: Wallet) => void;
  onDelete: (wallet: Wallet) => void;
  onAdjust: (wallet: Wallet) => void;
}

export function useWalletActionItems(
  wallet: Wallet,
  isDefault: boolean,
  { onToggleDefault, onEdit, onDelete, onAdjust }: WalletActionHandlers
): ActionSheetItem[] {
  const { t } = useLanguage();
  const { openQuickEntry } = useMobileChrome();
  const q = t.mobile.wallets;
  const adjust = t.spendingGroups.walletAdjust;
  return [
    {
      key: "record",
      icon: <Plus />,
      label: q.actRecord,
      onSelect: () => openQuickEntry({ mode: "out", walletId: wallet.id }),
    },
    {
      key: "move",
      icon: <ArrowLeftRight />,
      label: q.actTransferFrom,
      onSelect: () => openQuickEntry({ mode: "move", walletId: wallet.id }),
    },
    { key: "adjust", icon: <Scale />, label: adjust.action, onSelect: () => onAdjust(wallet) },
    {
      key: "default",
      icon: isDefault ? <StarOff /> : <Star />,
      label: isDefault ? q.actUnsetDefault : q.actSetDefault,
      onSelect: () => onToggleDefault(wallet, !isDefault),
    },
    { key: "edit", icon: <Pencil />, label: q.actEdit, onSelect: () => onEdit(wallet) },
    { key: "delete", icon: <Trash2 />, label: q.actDelete, tone: "danger", onSelect: () => onDelete(wallet) },
  ];
}

interface MobileWalletActionSheetProps extends WalletActionHandlers {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallet: Wallet | null;
  parent?: Wallet;
  isDefault: boolean;
  fmt: (n: number) => string;
}

export function MobileWalletActionSheet({
  open,
  onOpenChange,
  wallet,
  parent,
  isDefault,
  fmt,
  ...handlers
}: MobileWalletActionSheetProps) {
  const items = useWalletActionItems(wallet ?? { id: "", name: "", balance: 0 }, isDefault, handlers);
  if (!wallet) return null;
  const balance = fmt(wallet.balance || 0);
  return (
    <ActionSheet
      open={open}
      onOpenChange={onOpenChange}
      title={wallet.name}
      sub={parent ? `${parent.name}, ${balance}` : balance}
      items={items}
    />
  );
}
