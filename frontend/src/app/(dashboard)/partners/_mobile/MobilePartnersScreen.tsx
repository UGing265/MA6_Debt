"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileEmptyText, MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { MobileSearchField } from "@/components/mobile/MobileSearchField";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { foldText } from "@/lib/utils/foldText";
import { MobilePartnerFormSheet } from "./MobilePartnerFormSheet";
import { partnerState, stateTone } from "./partnerState";
import { useDefaultPartner } from "./useMobilePartnerDetail";

type Filter = "all" | "theyOwe" | "iOwe";

export function MobilePartnersScreen() {
  const { t } = useLanguage();
  const q = t.mobile.partners;
  const { partners, isLoading, error, refetch } = useDebtPartners();
  const { defaultPartnerId } = useDefaultPartner();
  const money = useMobileAmount();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);

  const header = useMemo(
    () => ({
      title: t.nav.partners,
      action: { icon: <Plus className="size-6" />, label: q.add, onPress: () => setCreating(true) },
    }),
    [t.nav.partners, q.add]
  );
  useMobileHeader(header);

  // Same order as desktop: default first, then balance, then name.
  const rows = useMemo(() => {
    const needle = foldText(query.trim());
    return partners
      .filter((p) => !needle || foldText(p.name).includes(needle))
      .filter((p) => filter === "all" || partnerState(p.balance) === filter)
      .sort((a, b) => {
        const aDef = a.id === defaultPartnerId;
        const bDef = b.id === defaultPartnerId;
        if (aDef !== bDef) return aDef ? -1 : 1;
        if (b.balance !== a.balance) return b.balance - a.balance;
        return a.name.localeCompare(b.name);
      });
  }, [partners, query, filter, defaultPartnerId]);

  const stateLabel = { theyOwe: q.theyOwe, iOwe: q.iOwe, settled: q.settled };

  let body;
  if (isLoading) body = <div className="h-40 animate-pulse rounded-3xl bg-white" />;
  else if (error) {
    body = (
      <div className="px-5 py-10 text-center">
        <p className="mb-4 text-pencil-gray">{t.mobile.common.loadError}</p>
        <button
          type="button"
          onClick={() => {
            refetch();
          }}
          className="h-12 cursor-pointer rounded-full bg-note-yellow px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {t.mobile.common.retry}
        </button>
      </div>
    );
  } else if (partners.length === 0) body = <MobileEmptyText>{q.empty}</MobileEmptyText>;
  else if (rows.length === 0) body = <MobileEmptyText>{q.noMatch}</MobileEmptyText>;
  else {
    body = (
      <MobileGroup>
        {rows.map((p) => {
          const st = partnerState(p.balance);
          const state = stateLabel[st];
          const isDefault = p.id === defaultPartnerId;
          return (
            <MobileListRow
              key={p.id}
              href={`/partners/${p.id}`}
              title={p.name}
              sub={isDefault ? `${t.mobile.common.default} · ${state}` : state}
              value={p.balance === 0 ? undefined : money.plain(Math.abs(p.balance))}
              tone={stateTone[st]}
              chevron
            />
          );
        })}
      </MobileGroup>
    );
  }

  return (
    <div>
      <MobileSearchField value={query} onChange={setQuery} placeholder={q.searchPlaceholder} label={q.searchPlaceholder} />
      <div className="mb-3">
        <MobileChips
          variant="seg"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: q.filterAll },
            { value: "theyOwe", label: q.filterTheyOwe },
            { value: "iOwe", label: q.filterIOwe },
          ]}
        />
      </div>
      {body}
      <MobilePartnerFormSheet open={creating} onOpenChange={setCreating} partner={null} />
    </div>
  );
}
