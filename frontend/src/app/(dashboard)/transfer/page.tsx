"use client";

import React from "react";
import { TransferForm } from "@/features/transfers/components/TransferForm";
import { PageHeader } from "@/components/ui/page-header";

import { useLanguage } from "@/context/LanguageContext";
import { ResponsiveSwitch } from "@/components/mobile/ResponsiveSwitch";
import { MobileQuickRouteRedirect } from "../_mobile/quick-entry/MobileQuickRouteRedirect";

function TransferDesktopPage() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-5xl space-y-6" data-testid="transfer-page">
      <PageHeader title={t.dashboard.page.transferTitle} description={t.dashboard.page.transferDescription} />
      <TransferForm />
    </div>
  );
}

export default function TransferPage() {
  return <ResponsiveSwitch mobile={<MobileQuickRouteRedirect mode="move" />} desktop={<TransferDesktopPage />} />;
}
