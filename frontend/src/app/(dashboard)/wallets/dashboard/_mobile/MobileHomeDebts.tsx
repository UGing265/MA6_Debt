"use client";

import { useRouter } from "next/navigation";
import { MobileEmptyText, MobileGroup, MobileSectionHeader } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { summarizeDebts } from "@/features/debt/utils/debtSummary";
import { useMobileAmount } from "@/hooks/useMobileAmount";

/** How many open debts the home screen lists before "See all". */
const MAX_ROWS = 5;

/** Home "Debts": what partners owe me, what I owe, and who still has an open debt. */
export function MobileHomeDebts({ partners }: { partners: DebtPartner[] }) {
  const { t } = useLanguage();
  const router = useRouter();
  const { withCurrency } = useMobileAmount();
  const q = t.mobile.partners;
  const s = t.wallets.page.stats.summary;
  const { theyOwe, iOwe, open } = summarizeDebts(partners);

  return (
    <>
      <MobileSectionHeader
        title={s.debtsTitle}
        action={{ label: t.mobile.common.seeAll, onClick: () => router.push("/partners") }}
      />
      <MobileGroup>
        <div className="grid grid-cols-2 gap-2.5 p-3">
          <div className="rounded-2xl bg-green-50 p-3">
            <p className="text-[13px] font-semibold text-money-green">{q.theyOwe}</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums">{withCurrency(theyOwe)}</p>
          </div>
          <div className="rounded-2xl bg-red-50 p-3">
            <p className="text-[13px] font-semibold text-support-red">{q.iOwe}</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums">{withCurrency(iOwe)}</p>
          </div>
        </div>
        {open.length === 0 ? (
          <MobileEmptyText>{s.noDebts}</MobileEmptyText>
        ) : (
          open.slice(0, MAX_ROWS).map((p) => (
            <MobileListRow
              key={p.id}
              href={`/partners/${p.id}`}
              title={p.name}
              sub={p.balance > 0 ? q.theyOwe : q.iOwe}
              value={withCurrency(Math.abs(p.balance))}
              tone={p.balance > 0 ? "success" : "danger"}
              chevron
            />
          ))
        )}
      </MobileGroup>
    </>
  );
}
