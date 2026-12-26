"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { sendPresence } from "../api/presence";
import { presencePageForPath } from "../utils/mapPage";

const PRESENCE_INTERVAL_MS = 60_000;

export function usePresence() {
  const pathname = usePathname() ?? "/";

  useEffect(() => {
    const page = presencePageForPath(pathname);

    const ping = () => {
      if (document.visibilityState !== "visible") return;
      sendPresence(page).catch(() => undefined);
    };

    let intervalId: number | null = null;
    const stop = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };
    const start = () => {
      if (intervalId === null) {
        intervalId = window.setInterval(ping, PRESENCE_INTERVAL_MS);
      }
    };

    ping();
    if (document.visibilityState === "visible") start();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        ping();
        start();
      } else {
        stop();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [pathname]);
}
