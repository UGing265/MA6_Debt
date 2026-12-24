import { cn } from "@/lib/utils";

interface MobileSwitchRowProps {
  label: string;
  sub?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function MobileSwitchRow({ label, sub, checked, onChange, disabled }: MobileSwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-[58px] w-full cursor-pointer items-center gap-3 px-4 py-2 text-left disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink"
    >
      <span className="min-w-0 flex-1">
        <b className="block text-base">{label}</b>
        {sub && <small className="block text-sm text-pencil-gray">{sub}</small>}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-8 w-[52px] flex-none rounded-full transition-colors duration-200 motion-reduce:transition-none",
          "after:absolute after:top-[3px] after:left-[3px] after:size-[26px] after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-200 after:content-[''] motion-reduce:after:transition-none",
          checked ? "bg-amber-ring after:translate-x-5" : "bg-[#D6D3C4]"
        )}
      />
    </button>
  );
}
