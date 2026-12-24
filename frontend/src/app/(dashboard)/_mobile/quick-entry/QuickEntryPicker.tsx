"use client";

import { useMemo, useState } from "react";
import { MobileDayLabel, MobileEmptyText, MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileSearchField } from "@/components/mobile/MobileSearchField";
import { useLanguage } from "@/context/LanguageContext";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import type { Wallet } from "@/features/wallet/types/wallet";
import { foldText } from "@/lib/utils/foldText";
import { QuickEntryViewHeader } from "./QuickEntryViewHeader";

interface QuickEntryPickerProps {
  kind: "wallet" | "partner";
  /** All wallets, parents included: only child wallets are selectable, parents name the groups. */
  wallets: Wallet[];
  partners: DebtPartner[];
  selectedId: string;
  recentIds: string[];
  fmt: (n: number) => string;
  onSelect: (id: string) => void;
  onBack: () => void;
}

export function QuickEntryPicker({
  kind,
  wallets,
  partners,
  selectedId,
  recentIds,
  fmt,
  onSelect,
  onBack,
}: QuickEntryPickerProps) {
  const { t } = useLanguage();
  const q = t.mobile.quick;
  const [query, setQuery] = useState("");
  const folded = foldText(query.trim());

  const { groups, recent, childCount } = useMemo(() => {
    const parentNames = new Map(wallets.filter((w) => !w.parentWalletId).map((w) => [w.id, w.name]));
    const children = wallets.filter((w) => w.parentWalletId);
    const parentOf = (w: Wallet) => parentNames.get(w.parentWalletId ?? "") ?? t.mobile.common.unknown;
    const matched = children.filter((w) => foldText(`${w.name} ${parentOf(w)}`).includes(folded));
    const byParent = new Map<string, Wallet[]>();
    for (const w of matched) byParent.set(parentOf(w), [...(byParent.get(parentOf(w)) ?? []), w]);
    const recentWallets = recentIds
      .map((id) => children.find((w) => w.id === id))
      .filter((w): w is Wallet => Boolean(w));
    return {
      groups: [...byParent.entries()],
      recent: recentWallets.map((w) => ({ wallet: w, parent: parentOf(w) })),
      childCount: children.length,
    };
  }, [wallets, folded, recentIds, t.mobile.common.unknown]);

  const partnerMatches = partners.filter((p) => foldText(p.name).includes(folded));
  const partnerBody = kind === "partner" ? renderPartners() : null;
  const walletEmpty = kind === "wallet" && childCount === 0 ? <MobileEmptyText>{q.noWallets}</MobileEmptyText> : null;
  const walletRow = (w: Wallet, sub?: string) => (
    <MobileListRow
      key={w.id}
      variant="slim"
      title={w.name}
      sub={sub}
      value={fmt(w.balance)}
      selected={w.id === selectedId}
      onClick={() => onSelect(w.id)}
    />
  );

  function renderPartners() {
    if (partners.length === 0) return <MobileEmptyText>{q.noPartners}</MobileEmptyText>;
    if (partnerMatches.length === 0) return <MobileEmptyText>{q.noPartnerMatch}</MobileEmptyText>;
    return (
      <MobileGroup>
        {partnerMatches.map((p) => (
          <MobileListRow
            key={p.id}
            avatar={p.name.charAt(0).toUpperCase()}
            title={p.name}
            sub={partnerState(p.balance)}
            value={p.balance ? fmt(Math.abs(p.balance)) : undefined}
            tone={partnerTone(p.balance)}
            selected={p.id === selectedId}
            onClick={() => onSelect(p.id)}
          />
        ))}
      </MobileGroup>
    );
  }

  function partnerState(balance: number) {
    if (balance === 0) return t.mobile.partners.settled;
    return balance > 0 ? t.mobile.partners.theyOwe : t.mobile.partners.iOwe;
  }

  function partnerTone(balance: number) {
    if (balance === 0) return undefined;
    return balance > 0 ? ("success" as const) : ("danger" as const);
  }

  return (
    <div className="flex h-[min(700px,calc(100dvh-120px))] flex-col">
      <QuickEntryViewHeader title={kind === "partner" ? q.choosePartner : q.chooseWallet} onBack={onBack} />
      <MobileSearchField
        value={query}
        onChange={setQuery}
        label={t.mobile.common.search}
        placeholder={kind === "partner" ? q.searchPartner : q.searchWallets.replace("{count}", String(childCount))}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 [scrollbar-width:none]">
        {partnerBody ?? walletEmpty ?? (
          <>
            {!folded && recent.length > 0 && (
              <>
                <MobileDayLabel sticky>{q.recentWallets}</MobileDayLabel>
                <MobileGroup>{recent.map((r) => walletRow(r.wallet, r.parent))}</MobileGroup>
              </>
            )}
            {groups.length === 0 && <MobileEmptyText>{q.noWalletMatch}</MobileEmptyText>}
            {groups.map(([parent, list]) => (
              <div key={parent}>
                <MobileDayLabel sticky>{parent}</MobileDayLabel>
                <MobileGroup>{list.map((w) => walletRow(w))}</MobileGroup>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
