"use client";

import { useState } from "react";
import { Check, ChevronDown, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { cn } from "@/lib/utils";
import { updateBigGroup, updateGroup } from "../api/spendingGroups";
import { triggerSpendingGroupsRefresh } from "../hooks/useSpendingGroups";
import type { BigGroup, SpendingGroup, SpendingGroupsData } from "../types/spendingGroups";
import { groupColor } from "../utils/palette";
import { GroupIcon } from "./GroupIcon";

interface PickerListProps {
  data: SpendingGroupsData;
  value: string | null;
  onSelect: (id: string | null) => void;
  onAddGroup: (bigId?: string) => void;
  onEditGroup: (group: SpendingGroup) => void;
  onAddBig: () => void;
  onEditBig: (big: BigGroup) => void;
}

const iconBtn =
  "grid size-11 flex-none cursor-pointer place-items-center rounded-full text-pencil-gray transition-colors hover:bg-paper-chip motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink";
const card = "divide-y divide-paper-line overflow-hidden rounded-2xl border border-paper-line bg-white";
const textBtn =
  "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-paper-line bg-white px-3 text-base font-bold focus-visible:outline-2 focus-visible:outline-amber-ink";

export function PickerList({ data, value, onSelect, onAddGroup, onEditGroup, onAddBig, onEditBig }: PickerListProps) {
  const { t } = useLanguage();
  const p = t.spendingGroups.picker;
  const [showHidden, setShowHidden] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const active = data.bigGroups.filter((b) => !b.isArchived);
  const hiddenBigs = data.bigGroups.filter((b) => b.isArchived);
  const hiddenGroups = active.flatMap((b) => b.groups.filter((g) => g.isArchived).map((g) => ({ g, b })));
  const hiddenCount = hiddenBigs.length + hiddenGroups.length;

  const unhide = async (id: string, run: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await run();
      triggerSpendingGroupsRefresh();
    } catch (err: unknown) {
      toast.error(parseErrorResponse(err).general || t.spendingGroups.saveFailed);
    } finally {
      setBusyId(null);
    }
  };

  const showAgain = (id: string, label: string, run: () => Promise<unknown>) => (
    <button
      type="button"
      disabled={busyId === id}
      onClick={() => unhide(id, run)}
      className="min-h-11 flex-none cursor-pointer px-3 text-[15px] font-bold text-amber-ink disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber-ink"
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-3 pb-2">
      <div className={card}>
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onSelect(null)}
          className="flex min-h-12 w-full cursor-pointer items-center justify-between px-4 text-left text-base font-semibold active:bg-note-yellow-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink"
        >
          {t.spendingGroups.field.none}
          {value === null && <Check className="size-5 text-amber-ink" aria-label={p.selected} />}
        </button>
      </div>
      {active.length === 0 && <p className="py-4 text-center text-pencil-gray">{p.empty}</p>}
      {active.map((big) => (
        <section key={big.id}>
          <div className="flex min-h-11 items-center gap-2 pl-1">
            <span aria-hidden className="size-2.5 flex-none rounded-full" style={{ backgroundColor: groupColor(big.color) }} />
            <h3 className="min-w-0 flex-1 truncate text-sm font-bold text-pencil-gray">{big.name}</h3>
            <button type="button" aria-label={`${p.editBigGroup}: ${big.name}`} onClick={() => onEditBig(big)} className={iconBtn}>
              <Pencil className="size-4" aria-hidden />
            </button>
            <button type="button" aria-label={`${p.addGroup}: ${big.name}`} onClick={() => onAddGroup(big.id)} className={iconBtn}>
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
          <div className={card}>
            {big.groups.filter((g) => !g.isArchived).map((g) => (
              <div key={g.id} className={cn("flex items-center", value === g.id && "bg-note-yellow-soft")}>
                <button
                  type="button"
                  aria-pressed={value === g.id}
                  onClick={() => onSelect(g.id)}
                  className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink"
                >
                  <GroupIcon icon={g.icon} color={big.color} />
                  <b className="min-w-0 flex-1 truncate text-base">{g.name}</b>
                  {value === g.id && <Check className="size-5 flex-none text-amber-ink" aria-label={p.selected} />}
                </button>
                <button type="button" aria-label={`${p.editGroup}: ${g.name}`} onClick={() => onEditGroup(g)} className={cn(iconBtn, "mr-1")}>
                  <Pencil className="size-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="flex gap-2">
        <button type="button" onClick={() => onAddGroup()} className={textBtn}>
          <Plus className="size-5" aria-hidden />
          {p.addGroup}
        </button>
        <button type="button" onClick={onAddBig} className={textBtn}>
          <Plus className="size-5" aria-hidden />
          {p.addBigGroup}
        </button>
      </div>
      {hiddenCount > 0 && (
        <section>
          <button
            type="button"
            aria-expanded={showHidden}
            onClick={() => setShowHidden((s) => !s)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-1.5 pl-1 text-sm font-bold text-pencil-gray focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            {p.hidden} ({hiddenCount})
            <ChevronDown className={cn("size-4 transition-transform motion-reduce:transition-none", showHidden && "rotate-180")} aria-hidden />
          </button>
          {showHidden && (
            <div className={card}>
              {hiddenBigs.map((b) => (
                <div key={b.id} className="flex min-h-14 items-center gap-3 pl-4">
                  <span aria-hidden className="size-2.5 flex-none rounded-full" style={{ backgroundColor: groupColor(b.color) }} />
                  <b className="min-w-0 flex-1 truncate text-base text-pencil-gray">{b.name}</b>
                  {showAgain(b.id, t.spendingGroups.form.show, () =>
                    updateBigGroup(b.id, { name: b.name, color: b.color, countsTowardDailyLimit: b.countsTowardDailyLimit, isArchived: false })
                  )}
                </div>
              ))}
              {hiddenGroups.map(({ g, b }) => (
                <div key={g.id} className="flex min-h-14 items-center gap-3 pl-4">
                  <GroupIcon icon={g.icon} color={b.color} className="opacity-60" />
                  <b className="min-w-0 flex-1 truncate text-base text-pencil-gray">{g.name}</b>
                  {showAgain(g.id, t.spendingGroups.form.show, () =>
                    updateGroup(g.id, { name: g.name, icon: g.icon, bigGroupId: b.id, isArchived: false })
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
