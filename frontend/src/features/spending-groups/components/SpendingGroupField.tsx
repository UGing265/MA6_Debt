"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { findGroup, suggestedGroups, useSpendingGroups } from "../hooks/useSpendingGroups";
import { groupIcon } from "../utils/palette";
import { SpendingGroupPicker } from "./SpendingGroupPicker";

interface SpendingGroupFieldProps {
  value: string | null;
  onChange: (id: string | null) => void;
}

const chip =
  "inline-flex h-11 flex-none cursor-pointer items-center gap-1.5 rounded-full px-4 text-base font-semibold ring-1 ring-ink-black/10 transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink";

/** Optional group chips for an outgoing entry: suggested groups, then "All" for the full picker. */
export function SpendingGroupField({ value, onChange }: SpendingGroupFieldProps) {
  const { t } = useLanguage();
  const s = t.spendingGroups;
  const { data, isLoading, error, refetch } = useSpendingGroups();
  const [open, setOpen] = useState(false);

  const suggested = suggestedGroups(data).map((hit) => hit.group);
  const picked = findGroup(data, value)?.group;
  // A group chosen in the picker that is not suggested still shows as selected.
  const groups = picked && !suggested.some((g) => g.id === picked.id) ? [picked, ...suggested.slice(0, 3)] : suggested;

  return (
    <div>
      <div className="flex items-center justify-between pb-1.5 text-sm font-bold text-pencil-gray md:text-xs md:font-semibold md:text-ink-black">
        <span>{s.field.label}</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-my-2 -mr-2 h-11 cursor-pointer rounded-full px-3 text-base font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink md:hidden"
        >
          {s.field.all}
        </button>
      </div>
      <div
        role="group"
        aria-label={s.field.label}
        className="-mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:my-0 md:flex-wrap md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden"
      >
        {isLoading && !data && <span className="flex h-11 items-center text-pencil-gray">{s.loading}</span>}
        {error && !data && (
          <button type="button" onClick={() => void refetch()} className={cn(chip, "bg-white text-support-red")}>
            {s.retry}
          </button>
        )}
        {groups.map((g) => {
          const on = g.id === value;
          const Glyph = groupIcon(g.icon);
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={on}
              aria-label={on ? `${g.name}, ${s.field.clear}` : g.name}
              onClick={() => onChange(on ? null : g.id)}
              className={cn(chip, on ? "bg-ink-black text-white" : "bg-white")}
            >
              <Glyph className="size-4" aria-hidden />
              <span className="max-w-32 truncate">{g.name}</span>
            </button>
          );
        })}
        <button type="button" onClick={() => setOpen(true)} className={cn(chip, "hidden bg-white md:inline-flex")}>
          {s.field.all}
        </button>
      </div>
      <SpendingGroupPicker open={open} onOpenChange={setOpen} value={value} onSelect={onChange} />
    </div>
  );
}
