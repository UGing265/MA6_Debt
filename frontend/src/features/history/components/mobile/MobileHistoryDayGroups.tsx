"use client";

import { useMemo } from "react";
import { MobileDayLabel, MobileGroup } from "@/components/mobile/MobileGroup";
import { useLanguage } from "@/context/LanguageContext";
import type { HistoryDto } from "../../types/history";
import { dayGroupLabel, groupHistoryByDay } from "../../utils/historyDayGroups";
import { MobileHistoryRow } from "./MobileHistoryRow";

interface MobileHistoryDayGroupsProps {
  items: HistoryDto[];
  /** Pin each day label while its rows scroll. */
  stickyLabels?: boolean;
}

/** Rows grouped by local date in the given order (Hôm nay / Hôm qua / date). */
export function MobileHistoryDayGroups({ items, stickyLabels }: MobileHistoryDayGroupsProps) {
  const { t, dateLocale } = useLanguage();
  const groups = useMemo(() => groupHistoryByDay(items), [items]);
  const labels = { today: t.mobile.history.today, yesterday: t.mobile.history.yesterday };

  return (
    <>
      {groups.map((group) => (
        <section key={group.key}>
          <MobileDayLabel sticky={stickyLabels}>{dayGroupLabel(group.date, dateLocale, labels)}</MobileDayLabel>
          <MobileGroup>
            {group.rows.map((item) => (
              <MobileHistoryRow key={item.id} item={item} />
            ))}
          </MobileGroup>
        </section>
      ))}
    </>
  );
}
