"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMobileChrome, type QuickEntryMode } from "@/context/MobileChromeContext";

/** Mobile /quick-deduct and /transfer: open the quick-entry sheet over the dashboard. */
export function MobileQuickRouteRedirect({ mode }: { mode: QuickEntryMode }) {
  const router = useRouter();
  const { openQuickEntry } = useMobileChrome();
  useEffect(() => {
    openQuickEntry({ mode });
    router.replace("/dashboard");
  }, [mode, openQuickEntry, router]);
  return null;
}
