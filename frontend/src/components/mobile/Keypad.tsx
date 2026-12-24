import { Delete } from "lucide-react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "del"] as const;

interface KeypadProps {
  /** Receives "0".."9", "000" or "del". */
  onKey: (key: string) => void;
  deleteLabel: string;
}

export function Keypad({ onKey, deleteLabel }: KeypadProps) {
  return (
    <div className="grid grid-cols-3 gap-1 px-4 pt-2 [@media(max-height:780px)]:gap-0.5 [@media(max-height:780px)]:pt-1">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onKey(key)}
          aria-label={key === "del" ? deleteLabel : undefined}
          className="grid h-12 cursor-pointer touch-manipulation place-items-center rounded-[14px] text-2xl font-semibold select-none active:bg-[#F3E3B0] focus-visible:outline-2 focus-visible:outline-amber-ink [@media(max-height:780px)]:h-[38px]"
        >
          {key === "del" ? <Delete className="size-6" aria-hidden /> : key}
        </button>
      ))}
    </div>
  );
}
