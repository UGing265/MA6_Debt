"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, PanelLeft } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { MobileHeaderBar } from "@/components/mobile/MobileHeaderBar";
import { PageHeader } from "@/components/ui/page-header";
import { useLanguage } from "@/context/LanguageContext";
import { logout } from "@/features/auth/api/auth";
import { cn } from "@/lib/utils";
import { AdminBottomNav } from "./AdminBottomNav";
import { AdminSidebar } from "./AdminSidebar";

export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const pathname = usePathname() ?? "/admin";
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const page = pathname.startsWith("/admin/activity") ? t.admin.activity : t.admin.users;

  const handleSignOut = () => {
    logout()
      .catch(() => undefined)
      .then(() => router.replace("/login"));
  };

  return (
    <div className="min-h-screen bg-[#FFFBEB] text-ink-black">
      <AdminSidebar open={sidebarOpen} pathname={pathname} onSignOut={handleSignOut} />

      <div className={cn("min-h-screen transition-all duration-300", sidebarOpen ? "md:ml-[225px]" : "ml-0")}>
        <header className="sticky top-0 z-20 hidden h-14 items-center border-b border-note-yellow/20 bg-[#FFFBEB]/95 px-4 backdrop-blur md:flex md:px-6">
          <button
            type="button"
            aria-label={sidebarOpen ? t.a11y.closeSidebar : t.a11y.openSidebar}
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="cursor-pointer rounded-md p-1.5 text-ink-black transition-colors hover:bg-note-yellow/20"
          >
            <PanelLeft className="h-5 w-5" />
          </button>
        </header>
        <div className="md:hidden">
          <MobileHeaderBar
            title={page.title}
            action={{ icon: <LogOut className="size-6" aria-hidden />, label: t.admin.shell.signOut, onClick: handleSignOut }}
          />
        </div>
        <main className="px-4 pt-1 pb-[calc(96px+env(safe-area-inset-bottom))] md:p-6 md:pb-6">
          <PageHeader title={page.title} description={page.subtitle} className="hidden md:flex" />
          {children}
        </main>
      </div>

      <AdminBottomNav pathname={pathname} />
      <Toaster />
    </div>
  );
}
