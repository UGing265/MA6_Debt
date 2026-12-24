"use client";

import { cn } from "@/lib/utils";

interface MobileChipsProps<T extends string> {
  variant: "chips" | "seg";
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}

export function MobileChips<T extends string>({
  variant,
  options,
  value,
  onChange,
  label,
}: MobileChipsProps<T>) {
  const seg = variant === "seg";
  return (
    <div
      role="group"
      aria-label={label}
      className={
        seg
          ? "grid rounded-2xl bg-paper-chip p-1"
          : "-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
      style={seg ? { gridTemplateColumns: `repeat(${options.length}, 1fr)` } : undefined}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-amber-ink",
              seg
                ? "h-11 rounded-xl text-base font-bold"
                : "h-[46px] flex-none rounded-full px-[18px] text-base",
              seg && (on ? "bg-white text-ink-black shadow-sm" : "text-pencil-gray"),
              !seg && (on ? "bg-ink-black text-white" : "bg-white")
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
