import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

interface MobileValueRowProps {
  label: string;
  value: ReactNode;
  sub?: string;
  /** Small circle with an initial, before the value. */
  avatar?: string;
  onClick?: () => void;
}

export function MobileValueRow({ label, value, sub, avatar, onClick }: MobileValueRowProps) {
  const className =
    "flex h-[52px] w-full items-center justify-between gap-2.5 px-3.5 text-left text-base not-first:border-t not-first:border-paper-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink";
  const content = (
    <>
      <span className="font-semibold whitespace-nowrap text-pencil-gray">{label}</span>
      <b className="flex min-w-0 items-center gap-1.5 whitespace-nowrap tabular-nums">
        {avatar && (
          <span className="grid size-6 flex-none place-items-center rounded-full bg-note-yellow text-xs">
            {avatar}
          </span>
        )}
        <span className="truncate">{value}</span>
        {sub && <small className="text-sm font-semibold text-pencil-gray">{sub}</small>}
        {onClick && <ChevronRight className="size-[18px] flex-none text-neutral-gray-400" aria-hidden />}
      </b>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} cursor-pointer active:bg-note-yellow-soft`}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
