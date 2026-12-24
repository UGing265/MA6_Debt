"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { HandCoins, Pencil } from "lucide-react";
import { MobileEmptyText, MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { MobileHero } from "@/components/mobile/MobileHero";
import { MobileSwitchRow } from "@/components/mobile/MobileSwitchRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader, useMobileChrome } from "@/context/MobileChromeContext";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { MobileHistoryDayGroups } from "@/features/history/components/mobile/MobileHistoryDayGroups";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { MobilePartnerDeleteConfirm } from "./MobilePartnerDeleteConfirm";
import { MobilePartnerFormSheet } from "./MobilePartnerFormSheet";
import { partnerState } from "./partnerState";
import { useMobilePartnerDetail } from "./useMobilePartnerDetail";

export function MobilePartnerDetailScreen() {
  const { t } = useLanguage();
  const q = t.mobile.partners;
  const router = useRouter();
  const partnerId = useParams().id as string;
  const d = useMobilePartnerDetail(partnerId);
  const { openQuickEntry } = useMobileChrome();
  const money = useMobileAmount();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<DebtPartner | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { partner } = d;

  const header = useMemo(
    () => ({
      title: partner?.name ?? q.notFound,
      backHref: "/partners",
      action: partner
        ? { icon: <Pencil className="size-5" />, label: q.editAria, onPress: () => setEditing(true) }
        : undefined,
    }),
    [partner, q.notFound, q.editAria]
  );
  useMobileHeader(header);

  if (d.loading) return <div className="h-40 animate-pulse rounded-3xl bg-white" />;

  if (d.error) {
    return (
      <div className="px-5 py-10 text-center">
        <p className="mb-4 text-pencil-gray">{t.mobile.common.loadError}</p>
        <button
          type="button"
          onClick={() => {
            d.refetch();
          }}
          className="h-12 cursor-pointer rounded-full bg-note-yellow px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.retry}
        </button>
      </div>
    );
  }

  if (!partner) return <MobileEmptyText>{q.notFound}</MobileEmptyText>;

  const { balance } = partner;
  const label = { theyOwe: q.theyOwe, iOwe: q.iOwe, settled: q.settled }[partnerState(balance)];

  const hasRows = !d.historyLoading && d.items.length > 0;
  let historyBody = <MobileHistoryDayGroups items={d.items} />;
  if (d.historyLoading) historyBody = <div className="h-24 animate-pulse rounded-3xl bg-white" />;
  else if (d.items.length === 0) {
    const text = d.historyError ? t.mobile.common.loadError : q.noTransactions.replace("{name}", partner.name);
    historyBody = <MobileEmptyText>{text}</MobileEmptyText>;
  }

  return (
    <div>
      <MobileHero label={label} value={money.withCurrency(Math.abs(balance))} icon={<HandCoins aria-hidden />}>
        {balance !== 0 && (
          <button
            type="button"
            onClick={() => openQuickEntry({ mode: "repay", partnerId, amount: Math.abs(balance) })}
            className="mt-3.5 h-11 cursor-pointer rounded-full bg-ink-black px-5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            {balance > 0 ? q.repayTheyPay.replace("{name}", partner.name) : q.repayIPay}
          </button>
        )}
      </MobileHero>

      <MobileGroup>
        <MobileSwitchRow
          label={q.defaultPartner}
          checked={d.isDefault}
          onChange={(on) => {
            d.setDefault(on ? partnerId : null);
          }}
        />
      </MobileGroup>

      <MobileSectionHeader title={t.nav.history} />
      {historyBody}
      {hasRows && d.hasMore && (
        <button
          type="button"
          onClick={() => {
            d.loadMore();
          }}
          className="mx-auto mt-2 block h-12 cursor-pointer rounded-full bg-white px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.loadMore}
        </button>
      )}

      <MobilePartnerFormSheet
        open={editing}
        onOpenChange={setEditing}
        partner={partner}
        onDelete={(p) => {
          setDeleting(p);
          setDeleteOpen(true);
        }}
      />
      <MobilePartnerDeleteConfirm
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        partner={deleting}
        onDeleted={() => router.replace("/partners")}
      />
    </div>
  );
}
