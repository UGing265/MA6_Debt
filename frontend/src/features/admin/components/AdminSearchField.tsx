"use client";

import { Search } from "lucide-react";
import { MobileSearchField } from "@/components/mobile/MobileSearchField";

interface AdminSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}

/** Phone: the shared MobileSearchField. Desktop: the history page search input. */
export function AdminSearchField({ value, onChange, placeholder, ariaLabel }: AdminSearchFieldProps) {
  return (
    <>
      <div className="md:hidden">
        <MobileSearchField value={value} onChange={onChange} placeholder={placeholder} label={ariaLabel} />
      </div>
      <div className="relative hidden flex-1 md:block">
        <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-pencil-gray" aria-hidden />
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 font-medium text-ink-black shadow-xs transition-all placeholder:text-pencil-gray/70 hover:border-gray-300 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-note-yellow/30"
        />
      </div>
    </>
  );
}
