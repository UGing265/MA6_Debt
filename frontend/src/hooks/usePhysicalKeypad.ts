"use client";

import { useEffect } from "react";

/** Maps physical 0-9 and Backspace to keypad keys ("0".."9", "del"). Ignores typing in fields. */
export function usePhysicalKeypad(enabled: boolean, onKey: (key: string) => void) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target;
      if (
        el instanceof HTMLElement &&
        (el.matches("input, textarea") || el.isContentEditable)
      ) {
        return;
      }
      if (/^\d$/.test(e.key)) onKey(e.key);
      else if (e.key === "Backspace") onKey("del");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [enabled, onKey]);
}
