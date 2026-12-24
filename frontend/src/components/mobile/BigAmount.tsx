import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface BigAmountProps {
  value: number;
  sign?: "+" | "-";
  tone?: "danger" | "success" | "neutral";
  /** Show the blinking caret (this amount is the one being typed). */
  active?: boolean;
  /** Change this number on every keystroke to replay the bump animation. */
  bump?: number;
  size?: "lg" | "md";
  /** Currency mark, e.g. "đ". */
  currencyLabel: string;
  ariaLabel: string;
  onClick?: () => void;
}

function fontSize(size: "lg" | "md", length: number) {
  if (size === "md") return 40;
  if (length <= 9) return 48;
  return length <= 11 ? 40 : 32;
}

export function BigAmount({
  value,
  sign,
  tone = "neutral",
  active,
  bump,
  size = "lg",
  currencyLabel,
  ariaLabel,
  onClick,
}: BigAmountProps) {
  const text = value.toLocaleString("en-US");
  const zero = value === 0;
  const parts = text.split(",");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="flex w-full cursor-pointer items-start justify-center gap-1 py-2 font-bold focus-visible:outline-2 focus-visible:outline-amber-ink"
    >
      {sign && (
        <span
          aria-hidden
          className={cn(
            "mt-[9px] text-[28px] leading-none",
            tone === "danger" && "text-support-red",
            tone === "success" && "text-money-green"
          )}
        >
          {sign === "-" ? "−" : "+"}
        </span>
      )}
      <span
        key={bump}
        className={cn(
          "relative text-[length:var(--amt)] leading-[1.1] tracking-[-0.5px] tabular-nums",
          size === "lg" && "[@media(max-height:700px)]:text-4xl",
          bump ? "motion-safe:animate-mobile-bump" : undefined,
          zero && "text-ink-black/35",
          active &&
            "after:absolute after:top-[14%] after:-right-1 after:h-[72%] after:w-0.5 after:bg-amber-ring after:content-[''] motion-safe:after:animate-mobile-caret"
        )}
        style={{ "--amt": `${fontSize(size, text.length)}px` } as CSSProperties}
      >
        {parts.map((p, i) => (
          <span key={i}>
            {i > 0 && <span className="text-amber-ring">,</span>}
            {p}
          </span>
        ))}
      </span>
      <span className={cn("mt-1.5 ml-1.5 text-xl text-amber-ink", zero && "opacity-40")}>
        {currencyLabel}
      </span>
    </button>
  );
}
