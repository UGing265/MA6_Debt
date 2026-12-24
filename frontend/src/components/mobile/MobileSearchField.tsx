import { Search } from "lucide-react";

interface MobileSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
}

export function MobileSearchField({ value, onChange, placeholder, label }: MobileSearchFieldProps) {
  return (
    <label className="mt-0.5 mb-3 flex h-12 items-center gap-2.5 rounded-2xl bg-white px-3.5 text-pencil-gray focus-within:shadow-[inset_0_0_0_2px] focus-within:shadow-amber-ring">
      <Search className="size-5 flex-none" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-base font-semibold text-ink-black outline-none"
      />
    </label>
  );
}
