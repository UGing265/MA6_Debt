"use client";

import { Suspense } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { AdminActivityView } from "@/features/admin/components/AdminActivityView";
import { AdminLoadingState } from "@/features/admin/components/AdminStatePanel";

export default function AdminActivityPage() {
  const { t } = useLanguage();

  return (
    <Suspense fallback={<AdminLoadingState label={t.admin.activity.loading} />}>
      <AdminActivityView />
    </Suspense>
  );
}
