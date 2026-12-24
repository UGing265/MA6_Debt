"use client";

import { Trash2 } from "lucide-react";
import { ActionSheet } from "@/components/mobile/ActionSheet";
import { useLanguage } from "@/context/LanguageContext";
import { useDeleteWallet } from "@/features/wallet/hooks/useWallets";
import type { Wallet } from "@/features/wallet/types/wallet";

interface MobileWalletDeleteConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallet: Wallet | null;
  childCount: number;
  onDeleted: (wallet: Wallet) => void;
}

export function MobileWalletDeleteConfirm({ open, onOpenChange, wallet, childCount, onDeleted }: MobileWalletDeleteConfirmProps) {
  const { t } = useLanguage();
  const { mutateAsync: deleteWallet } = useDeleteWallet();
  const q = t.mobile.wallets;
  // Same rule as desktop `cannotDelete`: a wallet with children cannot be deleted.
  const blocked = childCount > 0;
  return (
    <ActionSheet
      open={open}
      onOpenChange={onOpenChange}
      title={q.deleteTitle}
      sub={blocked ? q.deleteChildrenWarning.replace("{count}", String(childCount)) : q.deleteSub}
      items={
        blocked || !wallet
          ? []
          : [
              {
                key: "delete",
                icon: <Trash2 />,
                label: t.mobile.common.delete,
                tone: "danger",
                onSelect: () => {
                  deleteWallet(wallet.id).then(() => onDeleted(wallet), () => {});
                },
              },
            ]
      }
    />
  );
}
