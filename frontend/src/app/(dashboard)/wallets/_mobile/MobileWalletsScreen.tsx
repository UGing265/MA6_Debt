"use client";

import { useMemo, useState } from "react";
import { Plus, Wallet as WalletIcon } from "lucide-react";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileDayLabel, MobileEmptyText, MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileHero } from "@/components/mobile/MobileHero";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileSearchField } from "@/components/mobile/MobileSearchField";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { foldText } from "@/lib/utils/foldText";
import type { Wallet } from "@/features/wallet/types/wallet";
import { MobileWalletDeleteConfirm } from "./MobileWalletDeleteConfirm";
import { MobileWalletFormSheet } from "./MobileWalletFormSheet";
import { aggregateBalance, useMobileWalletsData, useWalletSheets } from "./useMobileWalletsData";

type SortOption = "name-asc" | "name-desc" | "balance-high" | "balance-low";

interface Row {
  wallet: Wallet;
  balance: number;
  parent?: Wallet;
  childCount: number;
  hasDefaultChild: boolean;
}

export function MobileWalletsScreen() {
  const { t } = useLanguage();
  const q = t.mobile.wallets;
  const { wallets, isLoading, error, refetch, defaultWalletId, childrenOf, fmt } = useMobileWalletsData();
  const sheets = useWalletSheets();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("name-asc");

  const { openCreate } = sheets;
  const header = useMemo(
    () => ({
      title: t.mobile.shell.wallets,
      action: { icon: <Plus className="size-6" />, label: q.createWallet, onPress: () => openCreate(null) },
    }),
    [t, q.createWallet, openCreate]
  );
  useMobileHeader(header);

  const parents = wallets.filter((w) => !w.parentWalletId);
  const childTotal = wallets.length - parents.length;
  const rows = useMemo(() => {
    const build = (wallet: Wallet): Row => {
      const kids = childrenOf(wallet.id);
      const parent = wallet.parentWalletId ? wallets.find((w) => w.id === wallet.parentWalletId) : undefined;
      return {
        wallet,
        parent,
        childCount: kids.length,
        balance: parent ? wallet.balance || 0 : aggregateBalance(wallet, kids),
        hasDefaultChild: kids.some((k) => k.id === defaultWalletId),
      };
    };
    const folded = foldText(query.trim());
    const source = folded ? wallets.filter((w) => foldText(w.name).includes(folded)) : parents;
    return source.map(build).sort((a, b) => {
      switch (sortBy) {
        case "name-desc":
          return b.wallet.name.localeCompare(a.wallet.name);
        case "balance-high":
          return b.balance - a.balance;
        case "balance-low":
          return a.balance - b.balance;
        default:
          return a.wallet.name.localeCompare(b.wallet.name);
      }
    });
  }, [wallets, parents, query, sortBy, childrenOf, defaultWalletId]);

  const parentSub = (count: number, hasDefault: boolean) => {
    const base = q.childCount.replace("{count}", String(count));
    return hasDefault ? `${base}, ${q.hasDefault}` : base;
  };
  const total = parents.reduce((sum, p) => sum + aggregateBalance(p, childrenOf(p.id)), 0);
  const searching = query.trim() !== "";

  const sheetsView = (
    <>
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
        onDeleted={() => {}}
      />
    </>
  );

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

  return (
    <div data-testid="parent-wallet-list">
      <MobileHero label={q.totalBalance} value={fmt(total)} icon={<WalletIcon aria-hidden />}>
        <p className="text-sm font-semibold">
          {q.totalsSub.replace("{parents}", String(parents.length)).replace("{children}", String(childTotal))}
        </p>
      </MobileHero>
      {wallets.length === 0 ? (
        <>
          <MobileEmptyText>{q.empty}</MobileEmptyText>
          <button
            type="button"
            onClick={() => sheets.openCreate(null)}
            className="mx-auto block h-12 cursor-pointer rounded-full bg-note-yellow px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            {q.createWallet}
          </button>
        </>
      ) : (
        <>
          <MobileSearchField
            value={query}
            onChange={setQuery}
            label={t.mobile.common.search}
            placeholder={q.searchPlaceholder.replace("{count}", String(wallets.length))}
          />
          <div className="mb-3">
            <MobileChips
              variant="chips"
              label={t.wallets.page.sortLabel}
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: "name-asc", label: q.sortNameAsc },
                { value: "name-desc", label: q.sortNameDesc },
                { value: "balance-high", label: q.sortBalanceHigh },
                { value: "balance-low", label: q.sortBalanceLow },
              ]}
            />
          </div>
          {searching && <MobileDayLabel>{q.resultCount.replace("{count}", String(rows.length))}</MobileDayLabel>}
          {rows.length === 0 ? (
            <MobileEmptyText>{t.mobile.common.noMatch}</MobileEmptyText>
          ) : (
            <MobileGroup>
              {rows.map(({ wallet, parent, balance, childCount, hasDefaultChild }) => (
                <MobileListRow
                  key={wallet.id}
                  title={wallet.name}
                  sub={parent ? parent.name : parentSub(childCount, hasDefaultChild)}
                  value={fmt(balance)}
                  href={`/wallets/${wallet.id}`}
                  chevron
                />
              ))}
            </MobileGroup>
          )}
        </>
      )}
      {sheetsView}
    </div>
  );
}
