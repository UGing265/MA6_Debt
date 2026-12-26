"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { cn, formatVnd } from "@/lib/utils";
import { useSpendingByGroup } from "../hooks/useSpendingByGroup";
import { currentMonth, monthTitle, shiftMonth } from "../utils/month";
import { groupColor, UNGROUPED_COLOR } from "../utils/palette";
import { GroupIcon } from "./GroupIcon";
import { GroupRing, type RingSlice } from "./GroupRing";

const UNGROUPED_KEY = "ungrouped";
const navButton =
  "grid size-11 flex-none cursor-pointer place-items-center rounded-full text-ink-black hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-amber-ink";

/** History tab "by group": month switcher, half ring and one card per big group. Shared by web and mobile. */
export function GroupStats({ mobile = false }: { mobile?: boolean }) {
  const { t, locale } = useLanguage();
  const s = t.spendingGroups.stats;
  const amounts = useMobileAmount();
  const money = mobile ? amounts.withCurrency : formatVnd;
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isLoading, error, refetch } = useSpendingByGroup(month);

  const changeMonth = (next: string) => {
    setMonth(next);
    setSelected(null);
  };

  const atCurrent = month >= currentMonth();
  const nav = (
    <div className="flex items-center justify-between">
      <button type="button" className={navButton} aria-label={s.prevMonth} onClick={() => changeMonth(shiftMonth(month, -1))}>
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <b className="text-base">{monthTitle(month, locale, s.monthLabel.replace("{month}", s.monthShort))}</b>
      <button type="button" className={navButton} aria-label={s.nextMonth} disabled={atCurrent} onClick={() => changeMonth(shiftMonth(month, 1))}>
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </div>
  );

  if (!data) {
    return (
      <div className="space-y-4">
        {nav}
        {error ? (
          <div className="py-8 text-center">
            <p className="mb-3 text-pencil-gray">{error}</p>
            <button type="button" onClick={() => void refetch()} className="h-11 cursor-pointer rounded-full bg-note-yellow px-6 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink">
              {t.spendingGroups.retry}
            </button>
          </div>
        ) : (
          <div role="status" aria-label={s.loading} className="h-48 animate-pulse rounded-3xl bg-gray-100 motion-reduce:animate-none" />
        )}
      </div>
    );
  }

  const bigs = data.bigGroups.filter((b) => b.total > 0);
  const slices: RingSlice[] = bigs.map((b) => ({ key: b.id, label: b.name, color: groupColor(b.color), value: b.total, aria: "" }));
  if (data.ungroupedTotal > 0) {
    slices.push({ key: UNGROUPED_KEY, label: s.ungrouped, color: UNGROUPED_COLOR, value: data.ungroupedTotal, aria: "" });
  }
  const cards = [
    ...bigs.map((b) => ({ key: b.id, name: b.name, color: groupColor(b.color), total: b.total, bigColor: b.color, groups: b.groups.filter((g) => g.total > 0) })),
    ...(data.ungroupedTotal > 0
      ? [{ key: UNGROUPED_KEY, name: s.ungrouped, color: UNGROUPED_COLOR, total: data.ungroupedTotal, bigColor: null, groups: [] }]
      : []),
  ];
  const sum = slices.reduce((acc, x) => acc + x.value, 0);
  const percentOf = (x: RingSlice) => `${Math.round((x.value / sum) * 100)}%`;
  for (const x of slices) {
    x.aria = s.sliceLabel.replace("{name}", x.label).replace("{percent}", percentOf(x)).replace("{amount}", money(x.value));
  }
  const toggle = (key: string) => setSelected((cur) => (cur === key ? null : key));

  return (
    <div className={cn("space-y-4", isLoading && "opacity-60 transition-opacity motion-reduce:transition-none")}>
      {nav}
      {sum === 0 ? (
        <p className="py-8 text-center text-pencil-gray">{s.empty}</p>
      ) : (
        <GroupRing
          slices={slices}
          selectedKey={selected}
          onSelect={setSelected}
          ariaLabel={s.ringLabel}
          idleLabel={s.total}
          idleValue={money(sum)}
          percentOf={percentOf}
          money={money}
        />
      )}
      <div className="space-y-2">
        {cards.map((b) => {
          const open = selected === b.key;
          const color = b.color;
          return (
            <section
              key={b.key}
              className={cn("overflow-hidden rounded-2xl border bg-white transition-colors duration-200 motion-reduce:transition-none", "border-gray-200")}
              style={open ? { borderColor: color, boxShadow: `inset 0 0 0 1px ${color}` } : undefined}
            >
              <button
                type="button"
                aria-expanded={b.groups.length > 0 ? open : undefined}
                aria-pressed={b.groups.length > 0 ? undefined : open}
                onClick={() => toggle(b.key)}
                className="flex min-h-14 w-full cursor-pointer [-webkit-tap-highlight-color:transparent] items-center gap-3 px-4 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink"
              >
                <span aria-hidden className="size-3 flex-none rounded-full" style={{ backgroundColor: color }} />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-base">{b.name}</b>
                  {b.groups.length > 0 && (
                    <small className="block text-sm text-pencil-gray">{s.groupsCount.replace("{count}", String(b.groups.length))}</small>
                  )}
                </span>
                <span className="text-right">
                  <b className="block text-base tabular-nums">{money(b.total)}</b>
                  <small className="block text-sm text-pencil-gray">{Math.round((b.total / sum) * 100)}%</small>
                </span>
              </button>
              {open && b.groups.length > 0 && (
                <ul className="border-t border-gray-100 px-4 py-1">
                  {b.groups.map((g) => (
                    <li key={g.id} className="flex min-h-11 items-center gap-3">
                      <GroupIcon icon={g.icon} color={b.bigColor} className="size-8" />
                      <span className="min-w-0 flex-1 truncate font-semibold">{g.name}</span>
                      <span className="font-semibold tabular-nums">{money(g.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {data.adjustmentTotal > 0 && (
        <div className="flex min-h-11 items-center justify-between px-1 text-sm font-semibold text-pencil-gray">
          <span>{s.adjustment}</span>
          <span className="tabular-nums">{money(data.adjustmentTotal)}</span>
        </div>
      )}
    </div>
  );
}
