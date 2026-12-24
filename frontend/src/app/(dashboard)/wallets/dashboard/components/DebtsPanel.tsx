"use client";

import React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/context/LanguageContext";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { summarizeDebts } from "@/features/debt/utils/debtSummary";
import { cn, formatVnd } from "@/lib/utils";

/** How many open debts the dashboard lists before "See all". */
const MAX_ROWS = 6;

/** Desktop "Debts": what partners owe me, what I owe, and who still has an open debt. */
export const DebtsPanel: React.FC<{ partners: DebtPartner[] }> = ({ partners }) => {
  const { t } = useLanguage();
  const q = t.mobile.partners;
  const s = t.wallets.page.stats.summary;
  const { theyOwe, iOwe, open } = summarizeDebts(partners);

  return (
    <Card data-testid="debts-panel">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-2xl font-bold text-ink-black">{s.debtsTitle}</CardTitle>
        <Link href="/partners" className="text-sm font-semibold text-amber-700 hover:underline">
          {t.mobile.common.seeAll}
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
            <p className="text-sm font-semibold text-emerald-700">{q.theyOwe}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-ink-black">{formatVnd(theyOwe)}</p>
          </div>
          <div className="rounded-xl border border-red-100 bg-red-50/60 p-3">
            <p className="text-sm font-semibold text-red-600">{q.iOwe}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-ink-black">{formatVnd(iOwe)}</p>
          </div>
        </div>
        {open.length === 0 ? (
          <p className="py-4 text-center text-sm text-pencil-gray">{s.noDebts}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {open.slice(0, MAX_ROWS).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-1 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink-black">{p.name}</span>
                    <span className="block text-xs text-pencil-gray">{p.balance > 0 ? q.theyOwe : q.iOwe}</span>
                  </span>
                  <span
                    className={cn("font-bold tabular-nums", p.balance > 0 ? "text-emerald-700" : "text-red-600")}
                  >
                    {formatVnd(Math.abs(p.balance))}
                  </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
