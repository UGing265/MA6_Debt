"use client";

import { useId } from "react";

interface MobileTimeRowProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

/** Native time picker row; the whole row is the label so a tap anywhere focuses it. */
export function MobileTimeRow({ label, value, disabled, onChange }: MobileTimeRowProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex h-[52px] w-full items-center justify-between gap-2.5 px-3.5 text-base not-first:border-t not-first:border-paper-line"
    >
      <span className="font-semibold text-pencil-gray">{label}</span>
      <input
        id={id}
        type="time"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 cursor-pointer bg-transparent text-right font-bold tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-amber-ink disabled:opacity-50"
      />
    </label>
  );
}
