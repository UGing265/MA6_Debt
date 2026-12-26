"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_ITEMS, isAdminNavActive } from "./adminNav";

const slot =
  "flex h-16 cursor-pointer flex-col items-center justify-center gap-[3px] text-xs font-bold transition-transform duration-150 active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink";

/** Phone nav in the style of MobileBottomNav. */
export function AdminBottomNav({ pathname }: { pathname: string }) {
  const { t } = useLanguage();

  return (
    <nav
      aria-label={t.admin.shell.navLabel}
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-paper-line bg-white pb-[env(safe-area-inset-bottom,0px)] md:hidden"
    >
      {ADMIN_NAV_ITEMS.map(({ key, href, icon: Icon }) => {
        const on = isAdminNavActive(pathname, href);
        return (
          <Link
            key={key}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cn(slot, on ? "text-amber-ink" : "text-pencil-gray")}
          >
            <Icon className="size-[26px]" aria-hidden />
            {t.admin.shell[key]}
          </Link>
        );
      })}
    </nav>
  );
}
