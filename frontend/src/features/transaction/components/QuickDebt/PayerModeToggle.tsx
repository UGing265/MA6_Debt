import React from "react";
import { PayerMode } from "../../types/transaction";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";

interface PayerModeToggleProps {
  value: PayerMode;
  onChange: (mode: PayerMode) => void;
  disabled: boolean;
}

export const PayerModeToggle: React.FC<PayerModeToggleProps> = ({ value, onChange, disabled }) => {
  const { t } = useLanguage();
  const options = [
    { mode: PayerMode.ToiTra, label: t.quickDeduct.page.payerMode.toiTra },
    { mode: PayerMode.PartnerTra, label: t.quickDeduct.page.payerMode.partnerTra },
  ];

  return (
    <div className="space-y-1.5">
      <label className="block text-left text-xs font-semibold text-ink-black">{t.quickDeduct.page.whoPaid}</label>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => (
          <button
            key={option.mode}
            type="button"
            disabled={disabled}
            onClick={() => onChange(option.mode)}
            className={cn(
              "flex min-h-11 w-full items-center justify-center rounded-xl px-3 py-2 text-center text-sm font-bold transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
              value === option.mode
                ? "bg-note-yellow text-ink-black border-2 border-note-yellow hover:bg-amber-400"
                : "bg-white text-pencil-gray border border-gray-200 hover:bg-gray-50 hover:text-ink-black font-medium"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
};
