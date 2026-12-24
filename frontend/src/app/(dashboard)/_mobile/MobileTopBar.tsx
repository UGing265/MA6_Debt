"use client";

import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { MobileHeaderBar } from "@/components/mobile/MobileHeaderBar";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileHeaderValue } from "@/context/MobileChromeContext";
import { usePrivacy } from "@/context/PrivacyContext";

const HOLD_MS = 350;

export function MobileTopBar() {
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const header = useMobileHeaderValue();
  const { hideAmount, tempShow, toggleHideAmount, setTempShow } = usePrivacy();
  const timer = useRef<number | null>(null);
  const held = useRef(false);

  const s = t.mobile.shell;
  const defaultTitles: Record<string, string> = {
    "/dashboard": s.home,
    "/wallets": s.wallets,
    "/partners": s.partners,
    "/history": s.history,
    "/transfer": s.transfer,
    "/quick-deduct": s.quick,
    "/profile": s.settings,
    "/help": s.help,
  };
  const title =
    header?.title ??
    defaultTitles[pathname] ??
    defaultTitles[`/${pathname.split("/")[1]}`] ??
    t.dashboard.shell.appName;

  const goBack = () => {
    if (window.history.length > 1 || !header?.backHref) router.back();
    else router.push(header.backHref);
  };

  const startHold = () => {
    held.current = false;
    if (!hideAmount) return;
    timer.current = window.setTimeout(() => {
      held.current = true;
      setTempShow(true);
    }, HOLD_MS);
  };
  const endHold = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (held.current) setTempShow(false);
  };

  const showing = !hideAmount || tempShow;
  const EyeIcon = showing ? Eye : EyeOff;

  return (
    <div className="sticky top-0 z-20 md:hidden">
      <MobileHeaderBar
        title={title}
        sub={Boolean(header?.backHref)}
        onBack={header?.backHref ? goBack : undefined}
        backLabel={t.mobile.common.back}
        action={
          header?.action && {
            icon: header.action.icon,
            label: header.action.label,
            onClick: header.action.onPress,
          }
        }
        eye={
          <button
            type="button"
            aria-label={hideAmount ? s.showAmounts : s.hideAmounts}
            aria-pressed={hideAmount}
            title={hideAmount ? s.holdToPeek : undefined}
            onPointerDown={startHold}
            onPointerUp={endHold}
            onPointerLeave={endHold}
            onPointerCancel={endHold}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              if (held.current) held.current = false;
              else toggleHideAmount();
            }}
            className="grid size-12 flex-none cursor-pointer touch-manipulation place-items-center rounded-full select-none [-webkit-touch-callout:none] active:bg-note-yellow/30 focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            <EyeIcon className="size-6" aria-hidden />
          </button>
        }
      />
    </div>
  );
}
