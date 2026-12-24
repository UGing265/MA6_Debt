"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { cn } from "@/lib/utils";

const CLOSE_MS = 300;
const DRAG_CLOSE_PX = 90;
const SAFE_BOTTOM = "env(safe-area-inset-bottom,0px)";

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Keep the title for screen readers only. */
  hideTitle?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  hideTitle,
  children,
  footer,
  className,
}: BottomSheetProps) {
  // Radix has no exit transition for transforms: keep it mounted until the slide-out ends.
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) {
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setEntered(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
        setEntered(false);
      };
    }
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  const panelRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (startY.current === null || !panelRef.current) return;
    const dy = Math.max(0, e.clientY - startY.current);
    panelRef.current.style.transition = "none";
    panelRef.current.style.transform = `translateY(${dy}px)`;
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (startY.current === null || !panelRef.current) return;
    const dy = e.clientY - startY.current;
    startY.current = null;
    panelRef.current.style.transition = "";
    panelRef.current.style.transform = "";
    if (dy > DRAG_CLOSE_PX) onOpenChange(false);
  };

  return (
    <Dialog.Root open={mounted} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-ink-black/50 transition-opacity duration-300 motion-reduce:transition-none",
            entered ? "opacity-100" : "opacity-0"
          )}
        />
        <Dialog.Content
          ref={panelRef}
          aria-describedby={undefined}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col rounded-t-[28px] bg-paper-cream outline-none",
            "transition-transform duration-300 ease-sheet motion-reduce:transition-none",
            entered ? "translate-y-0" : "translate-y-[102%]",
            className
          )}
        >
          <div
            className="flex-none cursor-grab touch-none pt-2.5 pb-1"
            onPointerDown={(e) => {
              startY.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <div className="mx-auto h-[5px] w-10 rounded-full bg-ink-black/20" />
          </div>
          <Dialog.Title
            className={cn(
              "px-4 pt-1.5 pb-2.5 text-center text-xl font-bold",
              hideTitle && "sr-only"
            )}
          >
            {title}
          </Dialog.Title>
          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 [scrollbar-width:none]"
            style={footer ? { paddingBottom: 16 } : { paddingBottom: `calc(20px + ${SAFE_BOTTOM})` }}
          >
            {children}
          </div>
          {footer && (
            <div
              className="flex-none px-4 pt-3"
              style={{ paddingBottom: `calc(12px + ${SAFE_BOTTOM})` }}
            >
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
