"use client";

import React from "react";

interface ReminderToggleProps {
  labelId: string;
  descriptionId: string;
  checked: boolean;
  disabled: boolean;
  onLabel: string;
  offLabel: string;
  onChange: (checked: boolean) => void;
}

export function ReminderToggle({
  labelId,
  descriptionId,
  checked,
  disabled,
  onLabel,
  offLabel,
  onChange,
}: ReminderToggleProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span
        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
          checked ? "bg-green-100 text-green-800" : "bg-gray-200 text-pencil-gray"
        }`}
      >
        {checked ? onLabel : offLabel}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          className={`relative inline-flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
            checked ? "bg-note-yellow" : "bg-gray-300"
          }`}
        >
          <span
            className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
              checked ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </span>
      </button>
    </div>
  );
}
