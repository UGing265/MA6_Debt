"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AdminFilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface AdminFilterMenuProps<T extends string> {
  value: T;
  options: AdminFilterOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function AdminFilterMenu<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: AdminFilterMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative md:min-w-[200px]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          "flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-sm text-ink-black shadow-xs outline-none transition-all md:min-h-0 md:w-auto md:min-w-[200px]",
          open || value !== options[0]?.value
            ? "border-2 border-note-yellow font-semibold"
            : "border border-gray-200 font-medium hover:border-gray-300",
        )}
      >
        <span>{selected?.label}</span>
        <ChevronDown className={cn("ml-2 h-4 w-4 shrink-0 text-pencil-gray transition-transform duration-200", open && "rotate-180")} aria-hidden />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="listbox"
            aria-label={ariaLabel}
            className="absolute left-0 top-full z-20 mt-1.5 max-h-72 w-full min-w-[250px] max-w-[calc(100vw-2rem)] space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl md:left-auto md:right-0"
          >
            {options.map((option) => {
              const active = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-11 w-full cursor-pointer items-center justify-between gap-5 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    active ? "bg-note-yellow font-bold text-ink-black shadow-xs" : "font-medium text-ink-black hover:bg-amber-100/50",
                  )}
                >
                  <span>{option.label}</span>
                  {option.count !== undefined && (
                    <span className="tabular-nums text-pencil-gray">{option.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
