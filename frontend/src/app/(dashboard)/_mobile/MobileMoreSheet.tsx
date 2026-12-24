"use client";

import { ArrowLeftRight, CircleHelp, Settings, Users } from "lucide-react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { MobileGroup } from "@/components/mobile/MobileGroup";
import { MobileListRow } from "@/components/mobile/MobileListRow";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileChrome } from "@/context/MobileChromeContext";

export function MobileMoreSheet() {
  const { t } = useLanguage();
  const { moreOpen, setMoreOpen, openQuickEntry } = useMobileChrome();
  const s = t.mobile.shell;
  const close = () => setMoreOpen(false);

  return (
    <BottomSheet open={moreOpen} onOpenChange={setMoreOpen} title={s.more}>
      <MobileGroup>
        <MobileListRow avatar={<Users />} title={s.partners} href="/partners" onClick={close} />
        <MobileListRow
          avatar={<ArrowLeftRight />}
          title={s.transfer}
          onClick={() => {
            close();
            openQuickEntry({ mode: "move" });
          }}
        />
        <MobileListRow avatar={<Settings />} title={s.settings} href="/profile" onClick={close} />
        <MobileListRow avatar={<CircleHelp />} title={s.help} href="/help" onClick={close} />
      </MobileGroup>
    </BottomSheet>
  );
}
