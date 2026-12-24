"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ChevronDown, HelpCircle } from "lucide-react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { MobileChips } from "@/components/mobile/MobileChips";
import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import { useWallets } from "@/features/wallet/hooks/useWallets";
import type { HistoryKindTag } from "@/features/history/utils/historyKind";
import type { MobileHistoryFilter, MobileHistorySort } from "./useMobileHistoryList";

const actionChip =
  "flex h-[46px] flex-none cursor-pointer items-center gap-1.5 rounded-full bg-white px-[18px] text-base font-semibold focus-visible:outline-2 focus-visible:outline-amber-ink";
const TAGS: HistoryKindTag[] = ["salary", "bill", "repay", "consume"];

interface MobileHistoryFiltersProps {
  filter: MobileHistoryFilter;
  onFilter: (filter: MobileHistoryFilter) => void;
  walletId: string;
  onWallet: (id: string) => void;
  sort: MobileHistorySort;
  onSort: (sort: MobileHistorySort) => void;
}

export function MobileHistoryFilters({ filter, onFilter, walletId, onWallet, sort, onSort }: MobileHistoryFiltersProps) {
  const { t } = useLanguage();
  const h = t.mobile.history;
  const { data: wallets } = useWallets();
  const [walletOpen, setWalletOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTag, setHelpTag] = useState<HistoryKindTag | null>(null);

  const options = [
    { value: "all", label: h.kindAll },
    { value: "out", label: h.kindOut },
    { value: "in", label: h.kindIn },
    { value: "debt", label: h.kindDebt },
    { value: "repay", label: h.kindRepay },
    { value: "move", label: h.kindMove },
    { value: "bill", label: h.tagBill },
    { value: "consume", label: h.tagConsume },
    { value: "salary", label: h.tagSalary },
  ] satisfies { value: MobileHistoryFilter; label: string }[];

  // Same scope as desktop: root wallets and their direct children.
  const { list, parentNames } = useMemo(() => {
    const all = wallets ?? [];
    const roots = new Map(all.filter((w) => !w.parentWalletId).map((w) => [w.id, w.name]));
    return { list: all.filter((w) => !w.parentWalletId || roots.has(w.parentWalletId)), parentNames: roots };
  }, [wallets]);
  const walletName = list.find((w) => w.id === walletId)?.name;

  const closeHelp = (open: boolean) => {
    setHelpOpen(open);
    if (!open) setHelpTag(null);
  };
  const help = helpTag ? t.history.page.tagHelp[helpTag] : null;

  return (
    <div className="mb-3 space-y-2">
      <MobileChips variant="chips" label={h.kindAll} options={options} value={filter} onChange={onFilter} />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button type="button" className={actionChip} onClick={() => setWalletOpen(true)}>
          <span className="max-w-40 truncate">{walletName ?? h.walletFilter}</span>
          <ChevronDown className="size-4 flex-none" aria-hidden />
        </button>
        <button type="button" className={actionChip} onClick={() => onSort(sort === "newest" ? "oldest" : "newest")}>
          <ArrowUpDown className="size-4 flex-none" aria-hidden />
          {sort === "newest" ? h.newest : h.oldest}
        </button>
        <button type="button" className={actionChip} onClick={() => setHelpOpen(true)} aria-label={h.tagHelp}>
          <HelpCircle className="size-5 flex-none" aria-hidden />?
        </button>
      </div>

      <BottomSheet open={walletOpen} onOpenChange={setWalletOpen} title={h.walletFilter}>
        <MobileGroup>
          <MobileListRow
            variant="slim"
            title={h.allWallets}
            selected={!walletId}
            onClick={() => {
              onWallet("");
              setWalletOpen(false);
            }}
          />
          {list.map((w) => (
            <MobileListRow
              key={w.id}
              variant="slim"
              title={w.name}
              sub={w.parentWalletId ? parentNames.get(w.parentWalletId) : undefined}
              selected={w.id === walletId}
              onClick={() => {
                onWallet(w.id);
                setWalletOpen(false);
              }}
            />
          ))}
        </MobileGroup>
      </BottomSheet>

      <BottomSheet open={helpOpen} onOpenChange={closeHelp} title={help ? help.title : h.tagHelp}>
        {help ? (
          <div className="space-y-3 pb-2">
            <p className="text-base text-pencil-gray">{help.description}</p>
            <h3 className="text-sm font-bold text-pencil-gray uppercase">{t.history.page.commonUsage}</h3>
            <ul className="list-disc space-y-1 pl-5 text-base">
              {help.usage.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setHelpTag(null)}
              className="h-[52px] w-full cursor-pointer rounded-2xl bg-white text-base font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
            >
              {t.mobile.common.back}
            </button>
          </div>
        ) : (
          <MobileGroup>
            {TAGS.map((tag) => (
              <MobileListRow
                key={tag}
                variant="slim"
                title={t.history.page.tagHelp[tag].title}
                chevron
                onClick={() => setHelpTag(tag)}
              />
            ))}
          </MobileGroup>
        )}
      </BottomSheet>
    </div>
  );
}
