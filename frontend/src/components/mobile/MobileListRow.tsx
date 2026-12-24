import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type MobileTone = "danger" | "success";

interface MobileListRowProps {
  /** Initial letter or an icon element. */
  avatar?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  value?: ReactNode;
  valueSub?: ReactNode;
  tone?: MobileTone;
  chevron?: boolean;
  variant?: "default" | "slim" | "plain";
  selected?: boolean;
  href?: string;
  onClick?: () => void;
}

const toneText = { danger: "text-support-red", success: "text-money-green" } as const;

export function MobileListRow({
  avatar,
  title,
  sub,
  value,
  valueSub,
  tone,
  chevron,
  variant = "default",
  selected,
  href,
  onClick,
}: MobileListRowProps) {
  const interactive = Boolean(href || onClick);
  const className = cn(
    "relative flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-ink",
    "not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:h-px not-first:before:bg-paper-line not-first:before:content-['']",
    variant === "default" ? "min-h-[68px] not-first:before:left-[68px]" : "not-first:before:left-4",
    variant === "slim" && "min-h-[52px]",
    variant === "plain" && "min-h-[58px]",
    interactive ? "cursor-pointer active:bg-note-yellow-soft" : "cursor-default",
    selected && "bg-note-yellow-soft"
  );
  const content = (
    <>
      {avatar !== undefined && (
        <span
          className={cn(
            "grid size-10 flex-none place-items-center rounded-full font-bold [&_svg]:size-5",
            tone === "danger" && "bg-red-100 text-support-red",
            tone === "success" && "bg-green-100 text-money-green",
            !tone && "bg-note-yellow-soft text-amber-ink"
          )}
        >
          {avatar}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <b className={cn("block truncate text-base", selected && "text-amber-ink")}>{title}</b>
        {sub && <small className="block truncate text-sm text-pencil-gray">{sub}</small>}
      </span>
      {(value !== undefined || valueSub) && (
        <span className={cn("min-w-0 text-right text-base font-bold tabular-nums", tone && toneText[tone])}>
          {value}
          {valueSub && (
            <small className="block text-[13px] font-semibold text-pencil-gray">{valueSub}</small>
          )}
        </span>
      )}
      {chevron && <ChevronRight className="-mr-1 size-5 flex-none text-neutral-gray-400" aria-hidden />}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={className} onClick={onClick}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {content}
      </button>
    );
  }
  return <div className={className}>{content}</div>;
}
