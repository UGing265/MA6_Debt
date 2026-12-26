"use client";

import { cn } from "@/lib/utils";
import { groupColor } from "../utils/palette";
import { GroupGlyph } from "./GroupGlyph";

interface TransactionGroupTagProps {
  item: {
    spendingGroupName?: string | null;
    spendingGroupIcon?: string | null;
    spendingGroupColor?: number | null;
    isBalanceAdjustment?: boolean;
  };
  className?: string;
}

/** Small icon and name of the group of a transaction. Null when ungrouped or a wallet adjustment (its title says so). */
export function TransactionGroupTag({ item, className }: TransactionGroupTagProps) {
  const name = item.isBalanceAdjustment ? null : item.spendingGroupName;
  if (!name) return null;
  return (
    <span
      className={cn("inline-flex min-w-0 items-center gap-1 font-semibold", className)}
      style={{ color: groupColor(item.spendingGroupColor) }}
    >
      <GroupGlyph icon={item.spendingGroupIcon} className="size-3.5 flex-none" />
      <span className="truncate">{name}</span>
    </span>
  );
}
