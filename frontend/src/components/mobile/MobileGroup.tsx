import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function MobileGroup({ children }: { children: ReactNode }) {
  return <div className="mb-2 overflow-hidden rounded-[20px] bg-white">{children}</div>;
}

export function MobileDayLabel({ children, sticky }: { children: ReactNode; sticky?: boolean }) {
  return (
    <div
      className={cn(
        "px-1 pt-3.5 pb-2 text-sm font-bold text-pencil-gray",
        sticky && "sticky top-0 z-[1] bg-paper-cream"
      )}
    >
      {children}
    </div>
  );
}

interface MobileSectionHeaderProps {
  title: ReactNode;
  action?: { label: string; onClick: () => void };
}

export function MobileSectionHeader({ title, action }: MobileSectionHeaderProps) {
  return (
    <div className="flex min-h-12 items-center justify-between px-1 pt-2 text-[17px] font-bold">
      <h2>{title}</h2>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="min-h-11 cursor-pointer px-1 text-[15px] font-bold text-amber-ink focus-visible:outline-2 focus-visible:outline-amber-ink"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function MobileEmptyText({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-pencil-gray">{children}</p>;
}
