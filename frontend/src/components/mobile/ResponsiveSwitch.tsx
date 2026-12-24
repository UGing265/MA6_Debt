"use client";

import type { ReactNode } from "react";
import { useIsMobile } from "@/hooks/useIsMobile";

interface ResponsiveSwitchProps {
  mobile: ReactNode;
  desktop: ReactNode;
}

/**
 * Mounts exactly one tree. The server (and first client render) is the desktop tree,
 * wrapped in `display: contents` at md+ so it adds no box and desktop stays unchanged.
 */
export function ResponsiveSwitch({ mobile, desktop }: ResponsiveSwitchProps) {
  const isMobile = useIsMobile();
  return isMobile ? (
    <div className="md:hidden">{mobile}</div>
  ) : (
    <div className="hidden md:contents">{desktop}</div>
  );
}
