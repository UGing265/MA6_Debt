"use client";

import { AlertCircle, ArrowDownLeft, ArrowLeftRight, ArrowUpRight, HandCoins, Lock, Users } from "lucide-react";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileAmount } from "@/hooks/useMobileAmount";
import { GroupGlyph } from "@/features/spending-groups/components/GroupGlyph";
import { TransactionGroupTag } from "@/features/spending-groups/components/TransactionGroupTag";
import { PayerMode, type HistoryDto } from "../../types/history";
import {
  getHistoryKindTag,
  getHistoryKindTagClasses,
  stripRepayMarker,
} from "../../utils/historyKind";
import {
  getMobileHistoryDisplay,
  getMobileHistoryKind,
  type MobileHistorySub,
} from "../../utils/mobileHistoryKind";

const chip = "flex-none rounded-full px-2 py-px text-xs font-semibold";

/** Icon per transaction kind, shown in the row avatar. */
const kindIcons = {
  out: ArrowUpRight,
  in: ArrowDownLeft,
  debt: Users,
  repay: HandCoins,
  move: ArrowLeftRight,
} as const;

interface MobileHistoryRowProps {
  item: HistoryDto;
}

/** One transaction as a list row. Taps through to `/history/[id]`. */
export function MobileHistoryRow({ item }: MobileHistoryRowProps) {
  const { t } = useLanguage();
  const { withCurrency } = useMobileAmount();
  const h = t.mobile.history;

  const kind = getMobileHistoryKind(item);
  const display = getMobileHistoryDisplay(item);
  const kindLabels = {
    out: h.kindOut,
    in: h.kindIn,
    debt: h.kindDebt,
    repay: h.kindRepay,
    move: h.kindMove,
  };
  const tagLabels = {
    repay: h.kindRepay,
    bill: h.tagBill,
    consume: h.tagConsume,
    salary: h.tagSalary,
  };

  const adjustment = Boolean(item.isBalanceAdjustment);
  const title = adjustment ? t.spendingGroups.detail.adjustmentTitle : stripRepayMarker(item.note) || kindLabels[kind];
  const unknown = t.mobile.common.unknown;
  const subText = formatSub(display.sub, h.moveSub, unknown);

  const KindIcon = kindIcons[kind];
  const tag = getHistoryKindTag(item);
  const payerLabels = {
    [PayerMode.ToiTra]: t.dashboard.page.recentPayerMode.iPaid,
    [PayerMode.PartnerTra]: t.dashboard.page.recentPayerMode.partnerPaid,
  };
  const payerLabel = item.partnerId && item.payerMode != null ? payerLabels[item.payerMode] : null;
  const missingDebt = Boolean(item.partnerId) && !item.debtAmount;

  const sub = (
    <span className="flex items-center gap-1.5">
      <span className="min-w-0 truncate">{subText}</span>
      <TransactionGroupTag item={item} className="flex-none text-xs" />
      {payerLabel && (
        <span className={`${chip} bg-amber-100 text-amber-900`}>{payerLabel}</span>
      )}
      {tag && !item.spendingGroupName && <span className={`${chip} ${getHistoryKindTagClasses(tag)}`}>{tagLabels[tag]}</span>}
      {missingDebt && (
        <span className={`${chip} inline-flex items-center gap-1 bg-amber-100 text-amber-900`}>
          <AlertCircle className="size-3.5" aria-hidden />
          {h.missingDebt}
        </span>
      )}
      {item.isLocked && (
        <Lock className="size-3.5 flex-none text-neutral-gray-400" aria-label={h.locked} role="img" />
      )}
    </span>
  );

  return (
    <MobileListRow
      avatar={adjustment ? <GroupGlyph adjustment /> : <KindIcon aria-hidden />}
      title={title}
      sub={sub}
      value={`${display.sign}${withCurrency(display.amount)}`}
      valueSub={display.walletUnchanged ? h.walletUnchanged : undefined}
      tone={display.tone}
      href={`/history/${item.id}`}
    />
  );
}

function formatSub(sub: MobileHistorySub, moveTemplate: string, unknown: string): string {
  if (sub.type === "move") {
    return moveTemplate.replace("{from}", sub.from ?? unknown).replace("{to}", sub.to ?? unknown);
  }
  if (sub.type === "partner") return `${sub.partner}, ${sub.wallet ?? unknown}`;
  return [sub.wallet ?? unknown, sub.parent].filter(Boolean).join(", ");
}
