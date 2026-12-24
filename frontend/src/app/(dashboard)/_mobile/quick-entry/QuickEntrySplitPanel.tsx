"use client";

import { BigAmount } from "@/components/mobile/BigAmount";
import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import type { QuickEntrySplit, QuickEntryState } from "@/features/transaction/model/quickEntry";
import { debtDirectionLabel } from "./QuickEntryRows";
import { QuickEntryViewHeader } from "./QuickEntryViewHeader";

interface QuickEntrySplitPanelProps {
  state: QuickEntryState;
  partnerName: string;
  bump: number;
  fmt: (n: number) => string;
  onChoose: (split: QuickEntrySplit) => void;
  onBack: () => void;
}

export function QuickEntrySplitPanel({ state, partnerName, bump, fmt, onChoose, onBack }: QuickEntrySplitPanelProps) {
  const { t } = useLanguage();
  const q = t.mobile.quick;
  const cur = t.mobile.common.currency;
  const direction = debtDirectionLabel(q, state.iPaid, partnerName);
  const sub = (n: number) => `${direction} ${fmt(n)}`;
  const options: { key: QuickEntrySplit; title: string; sub: string }[] = [
    { key: "half", title: q.splitHalf, sub: sub(Math.round(state.amount / 2)) },
    {
      key: "all",
      title: (state.iPaid ? q.splitAllTheyOwe : q.splitAllIOwe).replace("{name}", partnerName),
      sub: sub(state.amount),
    },
    { key: "custom", title: q.splitCustom, sub: q.splitCustomHint },
  ];
  return (
    <div>
      <QuickEntryViewHeader title={q.splitTitle} onBack={onBack} />
      <div className="pt-2">
        <MobileGroup>
          {options.map((o) => (
            <MobileListRow
              key={o.key}
              variant="slim"
              title={o.title}
              sub={o.sub}
              selected={state.split === o.key}
              onClick={() => onChoose(o.key)}
            />
          ))}
        </MobileGroup>
      </div>
      {state.split === "custom" && (
        <div className="flex flex-col items-center pt-2">
          <small className="text-sm font-semibold text-pencil-gray">{direction}</small>
          <BigAmount
            value={state.customDebt}
            size="md"
            active
            bump={bump}
            currencyLabel={cur}
            ariaLabel={q.splitCustom}
          />
        </div>
      )}
    </div>
  );
}
