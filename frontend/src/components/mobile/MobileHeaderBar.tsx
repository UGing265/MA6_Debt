import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const iconButton =
  "grid size-12 flex-none cursor-pointer place-items-center rounded-full active:bg-note-yellow/30 focus-visible:outline-2 focus-visible:outline-amber-ink";

interface MobileHeaderBarProps {
  title: string;
  /** Sub page: smaller title and tighter left padding (back button sits there). */
  sub?: boolean;
  onBack?: () => void;
  backLabel?: string;
  action?: { icon: ReactNode; label: string; onClick: () => void };
  /** Slot for the hide-amounts eye button. */
  eye?: ReactNode;
}

export function MobileHeaderBar({ title, sub, onBack, backLabel, action, eye }: MobileHeaderBarProps) {
  return (
    <header
      className={cn(
        "flex-none bg-paper-cream pt-[env(safe-area-inset-top,0px)] pr-2",
        sub ? "pl-1" : "pl-5"
      )}
    >
      <div className="flex h-14 items-center">
        {onBack && (
          <button type="button" className={iconButton} onClick={onBack} aria-label={backLabel}>
            <ChevronLeft className="size-6" aria-hidden />
          </button>
        )}
        <h1 className={cn("min-w-0 flex-1 truncate font-bold", sub ? "text-xl" : "text-2xl")}>{title}</h1>
        {action && (
          <button type="button" className={iconButton} onClick={action.onClick} aria-label={action.label}>
            {action.icon}
          </button>
        )}
        {eye}
      </div>
    </header>
  );
}
