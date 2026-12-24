import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

interface MobileHelpDetailsProps {
  title: ReactNode;
  children: ReactNode;
}

export function MobileHelpDetails({ title, children }: MobileHelpDetailsProps) {
  return (
    <details className="group not-first:border-t not-first:border-paper-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 font-bold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <ChevronRight
          className="size-5 flex-none text-neutral-gray-400 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <div className="space-y-2 px-4 pb-4 text-[15px] leading-relaxed text-pencil-gray">{children}</div>
    </details>
  );
}
