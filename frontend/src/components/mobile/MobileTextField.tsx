"use client";

import { useId, useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";

interface MobileTextFieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Labels for the password visibility toggle; required for type="password". */
  toggleLabels?: { show: string; hide: string };
}

export function MobileTextField({
  label,
  value,
  onChange,
  error,
  toggleLabels,
  type = "text",
  ...rest
}: MobileTextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password" && toggleLabels;
  return (
    <div className="mb-3.5">
      <label htmlFor={id} className="block px-1 pb-1.5 text-sm font-bold text-pencil-gray">
        {label}
      </label>
      <div className="flex h-[52px] items-center rounded-2xl bg-white pr-1.5 pl-4 focus-within:shadow-[inset_0_0_0_2px] focus-within:shadow-amber-ring">
        <input
          {...rest}
          id={id}
          type={isPassword && visible ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? toggleLabels.hide : toggleLabels.show}
            aria-pressed={visible}
            className="grid size-11 cursor-pointer place-items-center text-pencil-gray focus-visible:outline-2 focus-visible:outline-amber-ink"
          >
            {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="px-1 pt-1.5 font-semibold text-support-red">
          {error}
        </p>
      )}
    </div>
  );
}
