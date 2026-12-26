"use client";

import { useMemo, useState } from "react";
import { MobileEmptyText } from "@/components/mobile/MobileGroup";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileSearchField } from "@/components/mobile/MobileSearchField";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeader } from "@/context/MobileChromeContext";
import { MobileHistoryDayGroups } from "@/features/history/components/mobile/MobileHistoryDayGroups";
import { GroupStats } from "@/features/spending-groups/components/GroupStats";
import { MobileHistoryFilters } from "./MobileHistoryFilters";
import { useMobileHistoryList } from "./useMobileHistoryList";

const secondary =
  "h-12 w-full cursor-pointer rounded-2xl bg-white text-base font-bold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber-ink";

export function MobileHistoryScreen() {
  const { t } = useLanguage();
  const h = t.mobile.history;
  const [query, setQuery] = useState("");
  const [walletId, setWalletId] = useState("");
  const [view, setView] = useState<"day" | "group">("day");
  const list = useMobileHistoryList(query, walletId);
  const { state, visible, filter } = list;

  const header = useMemo(() => ({ title: t.mobile.shell.history }), [t.mobile.shell.history]);
  useMobileHeader(header);

  const total = filter === "all" || state.hasNext ? state.total : visible.length;
  const firstLoad = state.loading && state.items.length === 0;

  let body;
  if (firstLoad) {
    body = <div className="h-40 animate-pulse rounded-3xl bg-white" />;
  } else if (state.error && state.items.length === 0) {
    body = (
      <div className="px-5 py-10 text-center">
        <p className="mb-4 text-pencil-gray">{t.mobile.common.loadError}</p>
        <button type="button" onClick={list.reload} className="h-12 cursor-pointer rounded-full bg-note-yellow px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink">
          {t.mobile.common.retry}
        </button>
      </div>
    );
  } else if (visible.length === 0) {
    body = state.loading ? <div className="h-40 animate-pulse rounded-3xl bg-white" /> : <MobileEmptyText>{h.noMatch}</MobileEmptyText>;
  } else {
    body = (
      <>
        <MobileHistoryDayGroups items={visible} />
        <p className="py-3 text-center text-sm font-semibold text-pencil-gray">
          {h.shown.replace("{shown}", String(visible.length)).replace("{total}", String(total))}
        </p>
      </>
    );
  }

  const viewTabs = (
    <div className="mb-3">
      <MobileChips
        variant="seg"
        label={t.spendingGroups.stats.tabs}
        value={view}
        onChange={setView}
        options={[
          { value: "day", label: t.spendingGroups.stats.byDay },
          { value: "group", label: t.spendingGroups.stats.byGroup },
        ]}
      />
    </div>
  );

  if (view === "group") {
    return (
      <div>
        {viewTabs}
        <GroupStats mobile />
      </div>
    );
  }

  return (
    <div>
      {viewTabs}
      <MobileSearchField value={query} onChange={setQuery} placeholder={h.searchPlaceholder} label={h.searchPlaceholder} />
      <MobileHistoryFilters
        filter={filter}
        onFilter={list.setFilter}
        walletId={walletId}
        onWallet={setWalletId}
        sort={list.sort}
        onSort={list.setSort}
      />
      {body}
      {state.hasNext && !firstLoad && (
        <button type="button" onClick={list.loadMore} disabled={state.loading} className={secondary}>
          {state.loading ? t.common.loading : t.mobile.common.loadMore}
        </button>
      )}
    </div>
  );
}
