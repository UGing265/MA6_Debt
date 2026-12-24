"use client";

import { useSyncExternalStore } from "react";

// Tailwind `md` is 768px, so mobile is strictly below it.
const QUERY = "(max-width: 767.98px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** True below the `md` breakpoint. Server snapshot is `false` so SSR renders the desktop tree. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}
