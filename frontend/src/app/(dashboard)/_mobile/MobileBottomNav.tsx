"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Ellipsis, House, Wallet, Zap } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileChrome } from "@/context/MobileChromeContext";
import { cn } from "@/lib/utils";

const MORE_ROUTES = ["/partners", "/profile", "/help", "/transfer"];
const slot =
  "flex h-16 cursor-pointer flex-col items-center justify-center gap-[3px] text-xs font-bold transition-transform duration-150 active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink";

const isOn = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export function MobileBottomNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const { moreOpen, setMoreOpen, openQuickEntry } = useMobileChrome();
  const s = t.mobile.shell;

  const link = (href: string, label: string, Icon: ComponentType<{ className?: string }>) => {
    const on = isOn(pathname, href);
    return (
      <Link
        href={href}
        aria-current={on ? "page" : undefined}
        className={cn(slot, on ? "text-amber-ink" : "text-pencil-gray")}
      >
        <Icon className="size-[26px]" aria-hidden />
        {label}
      </Link>
    );
  };
  const moreOn = moreOpen || MORE_ROUTES.some((r) => isOn(pathname, r));

  return (
    <nav
      aria-label={s.mainMenu}
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-paper-line bg-white pb-[env(safe-area-inset-bottom,0px)] md:hidden"
    >
      {link("/dashboard", s.home, House)}
      {link("/wallets", s.wallets, Wallet)}
      <button
        type="button"
        onClick={() => openQuickEntry({ mode: "out" })}
        aria-label={s.quick}
        className={cn(slot, "text-ink-black")}
      >
        <i className="-mt-6 grid size-14 place-items-center rounded-full bg-note-yellow shadow-[0_4px_12px_#B4530940]">
          <Zap className="size-[26px]" aria-hidden />
        </i>
      </button>
      {link("/history", s.history, Clock)}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={moreOpen}
        onClick={() => setMoreOpen(true)}
        className={cn(slot, moreOn ? "text-amber-ink" : "text-pencil-gray")}
      >
        <Ellipsis className="size-[26px]" aria-hidden />
        {s.more}
      </button>
    </nav>
  );
}
