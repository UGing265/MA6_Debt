"use client";

import type { ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { AdminShell } from "@/features/admin/components/AdminShell";
import { useAdminGuard } from "@/features/admin/hooks/useAdminGuard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const isAdmin = useAdminGuard();

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFFBEB] text-ink-black">
        <p className="text-sm font-semibold text-pencil-gray">{t.admin.shell.checkingAccess}</p>
      </main>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
