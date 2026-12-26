"use client";

import Image from "next/image";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_ITEMS, isAdminNavActive } from "./adminNav";

interface AdminSidebarProps {
  open: boolean;
  pathname: string;
  onSignOut: () => void;
}

/** Same markup and classes as the user sidebar in app/(dashboard)/layout.tsx. */
export function AdminSidebar({ open, pathname, onSignOut }: AdminSidebarProps) {
  const { t } = useLanguage();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden w-[225px] flex-col overflow-y-auto border-r border-note-yellow/20 bg-white/90 transition-transform duration-300 md:flex",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="border-b border-note-yellow/20 px-4 py-5">
        <div className="flex items-center gap-3">
          <Image
            src="/MA6.png"
            alt={t.dashboard.shell.logoAlt}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-2xl font-bold text-ink-black">{t.dashboard.shell.appName}</p>
            <p className="truncate text-sm text-pencil-gray">{t.admin.shell.subtitle}</p>
          </div>
        </div>
      </div>

      <nav aria-label={t.admin.shell.navLabel} className="space-y-1 px-2 py-4">
        {ADMIN_NAV_ITEMS.map(({ key, href, icon: Icon }) => {
          const active = isAdminNavActive(pathname, href);
          return (
            <Link
              key={key}
              href={href}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                active
                  ? "border-l-4 border-[#D97706] bg-amber-100/90 font-bold text-[#B45309] shadow-xs"
                  : "bg-amber-50/60 font-semibold text-amber-950 hover:bg-amber-100/80 hover:text-[#B45309]",
              )}
            >
              <Icon className="h-4 w-4 text-[#D97706]" aria-hidden />
              <span className="flex-1">{t.admin.shell[key]}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto p-3">
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-black hover:bg-note-yellow/10"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          {t.admin.shell.signOut}
        </button>
      </div>
    </aside>
  );
}
