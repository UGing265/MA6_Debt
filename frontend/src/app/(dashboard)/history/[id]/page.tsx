"use client";

import { TransactionDetailPage } from "@/features/history/components/TransactionDetailPage";
import { ResponsiveSwitch } from "@/components/mobile/ResponsiveSwitch";
import { MobileTransactionDetailScreen } from "../_mobile/MobileTransactionDetailScreen";

function HistoryDetailDesktopPage() {
  return <TransactionDetailPage />;
}

export default function HistoryDetailPage() {
  return <ResponsiveSwitch mobile={<MobileTransactionDetailScreen />} desktop={<HistoryDetailDesktopPage />} />;
}
