"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { MobileValueRow } from "@/components/mobile/MobileValueRow";
import { useLanguage } from "@/context/LanguageContext";
import { useCreateWallet, useUpdateWallet } from "@/features/wallet/hooks/useWallets";
import type { Wallet } from "@/features/wallet/types/wallet";
import { MobileWalletGroupPicker } from "./MobileWalletGroupPicker";

interface MobileWalletFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Wallet to edit; null creates a new one. */
  wallet: Wallet | null;
  /** Group preselected for a new wallet (the parent being viewed). */
  defaultParentId: string | null;
  wallets: Wallet[];
  onDelete: (wallet: Wallet) => void;
}

const buttonBase = "h-[52px] w-full cursor-pointer rounded-2xl text-base font-bold focus-visible:outline-2 focus-visible:outline-amber-ink";

function initialFields(wallet: Wallet | null, defaultParentId: string | null) {
  if (!wallet) return { name: "", description: "", parentId: defaultParentId };
  return { name: wallet.name, description: wallet.description ?? "", parentId: wallet.parentWalletId ?? null };
}

export function MobileWalletFormSheet({ open, onOpenChange, wallet, defaultParentId, wallets, onDelete }: MobileWalletFormSheetProps) {
  const { t } = useLanguage();
  const s = t.mobile.walletSheet;
  const { mutateAsync: createWallet } = useCreateWallet();
  const { mutateAsync: updateWallet } = useUpdateWallet();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [wasOpen, setWasOpen] = useState(false);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const init = initialFields(wallet, defaultParentId);
      setName(init.name);
      setDescription(init.description);
      setParentId(init.parentId);
      setPicking(false);
      setError("");
    }
  }

  const hasChildren = wallet ? wallets.some((w) => w.parentWalletId === wallet.id) : false;
  const parentName = wallets.find((w) => w.id === parentId)?.name ?? s.noGroup;

  const save = async () => {
    if (!name.trim()) {
      setError(s.nameRequired);
      return;
    }
    const data = { name: name.trim(), description: description.trim() || undefined };
    setSaving(true);
    try {
      if (wallet) await updateWallet({ id: wallet.id, data: { ...data, parentWalletId: parentId } });
      else await createWallet({ ...data, parentWalletId: parentId ?? undefined });
      onOpenChange(false);
    } catch {
      // the mutation hooks already toast the failure
    } finally {
      setSaving(false);
    }
  };

  let title = s.newTitle;
  if (picking) title = s.chooseGroup;
  else if (wallet) title = s.editTitle;
  const saveLabel = wallet ? t.mobile.common.save : s.create;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        picking ? (
          <button type="button" onClick={() => setPicking(false)} className={`${buttonBase} bg-white`}>
            {t.mobile.common.back}
          </button>
        ) : (
          <div className="space-y-2">
            <button type="button" onClick={save} disabled={saving} className={`${buttonBase} bg-note-yellow text-ink-black disabled:opacity-60`}>
              {saving ? t.mobile.common.saving : saveLabel}
            </button>
            {wallet && (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onDelete(wallet);
                }}
                className={`${buttonBase} bg-white text-support-red`}
              >
                {t.mobile.wallets.actDelete}
              </button>
            )}
          </div>
        )
      }
    >
      {picking ? (
        <MobileWalletGroupPicker
          wallets={wallets}
          editing={wallet}
          selectedId={parentId}
          onSelect={(id) => {
            setParentId(id);
            setPicking(false);
          }}
        />
      ) : (
        <>
          <MobileTextField
            label={s.name}
            value={name}
            onChange={(v) => {
              setName(v);
              setError("");
            }}
            placeholder={s.namePlaceholder}
            error={error}
            maxLength={100}
          />
          <div className="mb-3.5">
            <MobileGroup>
              <MobileValueRow label={s.group} value={parentName} onClick={hasChildren ? undefined : () => setPicking(true)} />
            </MobileGroup>
          </div>
          <MobileTextField label={`${s.description} (${t.mobile.common.optional})`} value={description} onChange={setDescription} />
        </>
      )}
    </BottomSheet>
  );
}
