"use client";

import type { ReactNode } from "react";
import { BottomSheet } from "./BottomSheet";
import { MobileGroup } from "./MobileGroup";
import { MobileListRow } from "./MobileListRow";

export interface ActionSheetItem {
  key: string;
  icon: ReactNode;
  label: string;
  tone?: "danger";
  onSelect: () => void;
}

interface ActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  sub?: string;
  items: ActionSheetItem[];
}

export function ActionSheet({ open, onOpenChange, title, sub, items }: ActionSheetProps) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title}>
      {sub && <p className="-mt-1.5 mb-3.5 text-center text-[15px] text-pencil-gray">{sub}</p>}
      <MobileGroup>
        {items.map((item) => (
          <MobileListRow
            key={item.key}
            avatar={item.icon}
            title={item.label}
            tone={item.tone}
            onClick={() => {
              onOpenChange(false);
              item.onSelect();
            }}
          />
        ))}
      </MobileGroup>
    </BottomSheet>
  );
}
