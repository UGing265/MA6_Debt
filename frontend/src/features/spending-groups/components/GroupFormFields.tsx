"use client";

import { useId, type ReactNode } from "react";
import { Check } from "lucide-react";
import { MobileSwitchRow } from "@/components/mobile/MobileSwitchRow";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { GROUP_COLORS } from "../utils/palette";

export const NAME_MAX = 40;

const fieldBox =
  "h-12 w-full rounded-2xl border border-paper-line bg-white px-4 text-base font-semibold outline-none focus-visible:border-amber-ring focus-visible:ring-2 focus-visible:ring-amber-ring/40";

export function FieldLabel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <label htmlFor={id} className="block pb-1.5 text-sm font-bold text-pencil-gray">
      {children}
    </label>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="pt-1.5 text-sm font-semibold text-support-red">
      {message}
    </p>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function TextField({ label, value, onChange, error }: TextFieldProps) {
  const id = useId();
  return (
    <div>
      <FieldLabel id={id}>{label}</FieldLabel>
      <input
        id={id}
        value={value}
        maxLength={NAME_MAX + 10}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={fieldBox}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
}

export function SelectField({ label, value, onChange, options, placeholder, error }: SelectFieldProps) {
  const id = useId();
  return (
    <div>
      <FieldLabel id={id}>{label}</FieldLabel>
      <select
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(fieldBox, "cursor-pointer")}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function ColorSwatches({ value, onChange }: { value: number; onChange: (color: number) => void }) {
  const { t } = useLanguage();
  const f = t.spendingGroups.form;
  return (
    <div>
      <FieldLabel>{f.color}</FieldLabel>
      <div role="group" aria-label={f.color} className="flex flex-wrap gap-2">
        {GROUP_COLORS.map((color, i) => (
          <button
            key={color}
            type="button"
            aria-label={t.spendingGroups.colors[i]}
            aria-pressed={value === i}
            onClick={() => onChange(i)}
            className="grid size-11 cursor-pointer place-items-center rounded-full transition-transform active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-ink"
          >
            <span className="grid size-9 place-items-center rounded-full text-white" style={{ backgroundColor: color }}>
              {value === i && <Check className="size-5" aria-hidden strokeWidth={3} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Switch on a white card, reusing the mobile switch row for web as well. */
export function SwitchCard(props: { label: string; sub?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-paper-line bg-white">
      <MobileSwitchRow {...props} />
    </div>
  );
}

interface FormActionsProps {
  saving: boolean;
  onCancel: () => void;
}

export function FormActions({ saving, onCancel }: FormActionsProps) {
  const { t } = useLanguage();
  const f = t.spendingGroups.form;
  return (
    <div className="grid grid-cols-2 gap-3 pt-1">
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="h-12 cursor-pointer rounded-[18px] border border-paper-line bg-white text-base font-bold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber-ink"
      >
        {f.cancel}
      </button>
      <button
        type="submit"
        disabled={saving}
        className="h-12 cursor-pointer rounded-[18px] bg-note-yellow text-base font-bold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink"
      >
        {saving ? f.saving : f.save}
      </button>
    </div>
  );
}
