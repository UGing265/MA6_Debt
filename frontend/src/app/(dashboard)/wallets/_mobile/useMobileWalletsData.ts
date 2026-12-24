"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { usePrivacy } from "@/context/PrivacyContext";
import { getUserPreferences, updateDefaultWallet } from "@/features/user/api/userApi";
import { useWallets } from "@/features/wallet/hooks/useWallets";
import type { Wallet } from "@/features/wallet/types/wallet";

/** Parent balance = own + children, same formula as the desktop wallets pages. */
export function aggregateBalance(parent: Wallet, children: Wallet[]): number {
  return (parent.balance || 0) + children.reduce((sum, child) => sum + (child.balance || 0), 0);
}

export function useMobileWalletsData() {
  const { t } = useLanguage();
  const { hideAmount, tempShow } = usePrivacy();
  const { data, isLoading, error, refetch } = useWallets();
  const [defaultWalletId, setDefaultWalletId] = useState("");

  useEffect(() => {
    let alive = true;
    getUserPreferences()
      .then((prefs) => alive && setDefaultWalletId(prefs.defaultWalletId || ""))
      .catch(() => alive && setDefaultWalletId(localStorage.getItem("defaultWalletId") || ""));
    return () => {
      alive = false;
    };
  }, []);

  const wallets = useMemo(() => data ?? [], [data]);
  const childrenOf = useCallback((id: string) => wallets.filter((w) => w.parentWalletId === id), [wallets]);

  const masked = hideAmount && !tempShow;
  const currency = t.mobile.common.currency;
  const fmt = useCallback(
    (n: number) => (masked ? "••••" : `${n.toLocaleString("en-US")} ${currency}`),
    [masked, currency]
  );

  // Mirrors desktop: local state and localStorage always change, an API failure is ignored.
  const setDefault = useCallback(
    async (walletId: string | null) => {
      setDefaultWalletId(walletId ?? "");
      if (walletId) localStorage.setItem("defaultWalletId", walletId);
      else localStorage.removeItem("defaultWalletId");
      try {
        await updateDefaultWallet(walletId);
      } catch {
        // desktop also ignores this failure
      }
      toast.success(walletId ? t.mobile.wallets.defaultSet : t.mobile.wallets.defaultUnset);
    },
    [t]
  );

  return { wallets, isLoading, error, refetch, defaultWalletId, setDefault, childrenOf, fmt };
}

interface SheetState {
  open: boolean;
  wallet: Wallet | null;
  parentId: string | null;
}
const closed: SheetState = { open: false, wallet: null, parentId: null };

/** Open state and target for the action, form and delete sheets. The target stays set while a sheet slides out. */
export function useWalletSheets() {
  const [action, setAction] = useState(closed);
  const [form, setForm] = useState(closed);
  const [del, setDel] = useState(closed);
  const setOpen = (set: typeof setAction) => (open: boolean) => set((s) => ({ ...s, open }));
  return {
    action,
    form,
    del,
    openAction: (wallet: Wallet) => setAction({ open: true, wallet, parentId: null }),
    openCreate: (parentId: string | null) => setForm({ open: true, wallet: null, parentId }),
    openEdit: (wallet: Wallet) => setForm({ open: true, wallet, parentId: wallet.parentWalletId ?? null }),
    openDelete: (wallet: Wallet) => setDel({ open: true, wallet, parentId: null }),
    setActionOpen: setOpen(setAction),
    setFormOpen: setOpen(setForm),
    setDelOpen: setOpen(setDel),
  };
}
