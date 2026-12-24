"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ResponsiveSwitch } from "@/components/mobile/ResponsiveSwitch";
import { MobilePartnerDetailScreen } from "../_mobile/MobilePartnerDetailScreen";

// Desktop has no partner detail page.
function DesktopRedirect() {
  const router = useRouter();
  useEffect(() => {
    // ResponsiveSwitch mounts the desktop tree first on a phone hard load: only redirect on a real desktop viewport.
    if (window.matchMedia("(min-width: 768px)").matches) router.replace("/partners");
  }, [router]);
  return null;
}

export default function PartnerDetailPage() {
  return <ResponsiveSwitch mobile={<MobilePartnerDetailScreen />} desktop={<DesktopRedirect />} />;
}
