"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Wallet as WalletIcon } from "lucide-react";
import { MobileEmptyText, MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { MobileHero } from "@/components/mobile/MobileHero";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import type { Wallet } from "@/features/wallet/types/wallet";
import { MobileAdjustBalanceSheet } from "./MobileAdjustBalanceSheet";
import { MobileWalletActionSheet, useWalletActionItems } from "./MobileWalletActionSheet";
import { MobileWalletDeleteConfirm } from "./MobileWalletDeleteConfirm";
import { MobileWalletFormSheet } from "./MobileWalletFormSheet";
import { aggregateBalance, useMobileWalletsData, useWalletSheets } from "./useMobileWalletsData";

const pill = "inline-flex h-9 items-center rounded-full bg-ink-black/10 px-3.5 text-sm font-bold";

function OwnActions({ items }: { items: ReturnType<typeof useWalletActionItems> }) {
  return (
    <MobileGroup>
      {items.map((item) => (
        <MobileListRow key={item.key} avatar={item.icon} title={item.label} tone={item.tone} onClick={item.onSelect} />
      ))}
    </MobileGroup>
  );
}

export function MobileWalletDetailScreen() {
  const { t } = useLanguage();
  const q = t.mobile.wallets;
  const router = useRouter();
  const walletId = useParams().id as string;
  const { wallets, isLoading, error, refetch, defaultWalletId, setDefault, childrenOf, fmt } = useMobileWalletsData();
  const sheets = useWalletSheets();
  const [adjust, setAdjust] = useState<{ open: boolean; wallet: Wallet | null }>({ open: false, wallet: null });

  const wallet = wallets.find((w) => w.id === walletId);
  const children = childrenOf(walletId);
  const parent = wallet?.parentWalletId ? wallets.find((w) => w.id === wallet.parentWalletId) : undefined;
  const isParent = !!wallet && !wallet.parentWalletId;

  const { openCreate } = sheets;
  const header = useMemo(
    () => ({
      title: wallet?.name ?? q.notFound,
      backHref: parent ? `/wallets/${parent.id}` : "/wallets",
      action: isParent
        ? { icon: <Plus className="size-6" />, label: q.createChild, onPress: () => openCreate(walletId) }
        : undefined,
    }),
    [wallet?.name, parent, isParent, q.notFound, q.createChild, openCreate, walletId]
  );
  useMobileHeader(header);

  const handlers = {
    onToggleDefault: (w: Wallet, on: boolean) => void setDefault(on ? w.id : null),
    onEdit: sheets.openEdit,
    onDelete: sheets.openDelete,
    onAdjust: (w: Wallet) => setAdjust({ open: true, wallet: w }),
  };
  const ownItems = useWalletActionItems(wallet ?? { id: "", name: "", balance: 0 }, defaultWalletId === walletId, handlers);

  if (isLoading) return <div className="h-40 animate-pulse rounded-3xl bg-white" />;

  if (error) {
    return (
      <div className="px-5 py-10 text-center">
        <p className="mb-4 text-pencil-gray">{t.mobile.common.loadError}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="h-12 cursor-pointer rounded-full bg-note-yellow px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.retry}
        </button>
      </div>
    );
  }

  if (!wallet) return <MobileEmptyText>{q.notFound}</MobileEmptyText>;

  const own = wallet.balance || 0;
  const hasDefaultChild = isParent && children.some((c) => c.id === defaultWalletId);

  return (
    <div>
      <MobileHero
        icon={<WalletIcon aria-hidden />}
        label={isParent ? q.totalChildren.replace("{count}", String(children.length)) : q.childBadge}
        value={fmt(isParent ? aggregateBalance(wallet, children) : own)}
        items={
          isParent
            ? [
                { label: q.ownBalance, value: fmt(own) },
                { label: q.children, value: children.length },
              ]
            : undefined
        }
      >
        {wallet.description && <p className="mt-3 text-[15px]">{wallet.description}</p>}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className={pill}>{isParent ? q.parentBadge : (parent?.name ?? q.childBadge)}</span>
          {defaultWalletId === walletId && <span className={pill}>{t.mobile.common.default}</span>}
          {hasDefaultChild && <span className={pill}>{q.hasDefault}</span>}
          {isParent && (
            <button
              type="button"
              onClick={() => handlers.onAdjust(wallet)}
              className="ml-auto h-9 cursor-pointer rounded-full bg-ink-black/10 px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
            >
              {t.spendingGroups.walletAdjust.action}
            </button>
          )}
          <button
            type="button"
            onClick={() => sheets.openEdit(wallet)}
            className={`${isParent ? "" : "ml-auto "}h-9 cursor-pointer rounded-full bg-ink-black px-4 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-amber-ink`}
          >
            {t.mobile.common.edit}
          </button>
        </div>
      </MobileHero>

      {isParent ? (
        <>
          <MobileSectionHeader title={q.children} action={{ label: q.createChild, onClick: () => openCreate(walletId) }} />
          {children.length === 0 ? (
            <MobileEmptyText>{q.noChildren}</MobileEmptyText>
          ) : (
            <MobileGroup>
              {children.map((c) => (
                <MobileListRow
                  key={c.id}
                  title={c.name}
                  sub={c.id === defaultWalletId ? t.mobile.common.default : undefined}
                  value={fmt(c.balance || 0)}
                  chevron
                  onClick={() => sheets.openAction(c)}
                />
              ))}
            </MobileGroup>
          )}
        </>
      ) : (
        <OwnActions items={ownItems} />
      )}

      <MobileWalletActionSheet
        open={sheets.action.open}
        onOpenChange={sheets.setActionOpen}
        wallet={sheets.action.wallet}
        parent={wallet}
        isDefault={sheets.action.wallet?.id === defaultWalletId}
        fmt={fmt}
        {...handlers}
      />
      <MobileAdjustBalanceSheet
        open={adjust.open}
        onOpenChange={(open) => setAdjust((s) => ({ ...s, open }))}
        wallet={adjust.wallet}
      />
      <MobileWalletFormSheet
        open={sheets.form.open}
        onOpenChange={sheets.setFormOpen}
        wallet={sheets.form.wallet}
        defaultParentId={sheets.form.parentId}
        wallets={wallets}
        onDelete={sheets.openDelete}
      />
      <MobileWalletDeleteConfirm
        open={sheets.del.open}
        onOpenChange={sheets.setDelOpen}
        wallet={sheets.del.wallet}
        childCount={sheets.del.wallet ? childrenOf(sheets.del.wallet.id).length : 0}
        onDeleted={(w) => {
          if (w.id === walletId) router.replace(parent ? `/wallets/${parent.id}` : "/wallets");
        }}
      />
    </div>
  );
}
