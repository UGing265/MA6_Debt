"use client";

import { cn } from "@/lib/utils";

export interface RingSlice {
  key: string;
  label: string;
  color: string;
  value: number;
  /** Full screen reader text, see t.spendingGroups.stats.sliceLabel. */
  aria: string;
}

interface GroupRingProps {
  slices: RingSlice[];
  selectedKey: string | null;
  onSelect: (key: string | null) => void;
  ariaLabel: string;
  /** Text under the center line when nothing is selected. */
  idleLabel: string;
  idleValue: string;
  percentOf: (slice: RingSlice) => string;
  money: (n: number) => string;
}

const CX = 110;
const CY = 110;
const R = 84;
const point = (angle: number) => `${(CX + R * Math.cos(angle)).toFixed(2)} ${(CY + R * Math.sin(angle)).toFixed(2)}`;

/** Half ring (left over the top to right). A slice never exceeds half a turn, so the large-arc flag stays 0. */
export function GroupRing({ slices, selectedKey, onSelect, ariaLabel, idleLabel, idleValue, percentOf, money }: GroupRingProps) {
  const sum = slices.reduce((s, x) => s + x.value, 0);
  const selected = slices.find((s) => s.key === selectedKey) ?? null;
  const starts = slices.map((_, i) => Math.PI + (slices.slice(0, i).reduce((s, x) => s + x.value, 0) / sum) * Math.PI);

  return (
    <svg viewBox="0 0 220 124" role="group" aria-label={ariaLabel} className="mx-auto block w-full max-w-[320px] touch-manipulation select-none">
      {slices.map((slice, i) => {
        const start = starts[i];
        const end = start + (slice.value / sum) * Math.PI;
        const d = `M ${point(start)} A ${R} ${R} 0 0 1 ${point(end)}`;
        const on = slice.key === selectedKey;
        return (
          <path
            key={slice.key}
            d={d}
            fill="none"
            stroke={slice.color}
            strokeWidth={on ? 30 : 20}
            strokeOpacity={selectedKey && !on ? 0.3 : 1}
            role="button"
            tabIndex={0}
            aria-label={slice.aria}
            aria-pressed={on}
            onClick={() => onSelect(on ? null : slice.key)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(on ? null : slice.key);
              }
            }}
            className={cn(
              "cursor-pointer transition-[stroke-width,stroke-opacity] duration-200 motion-reduce:transition-none",
              "outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]",
              // A selected arc is already 30 wide, so focus widens it one step more.
              on ? "focus-visible:[stroke-width:34]" : "focus-visible:[stroke-width:30]"
            )}
          />
        );
      })}
      <text x={CX} y={CY - 22} textAnchor="middle" className="fill-pencil-gray text-[11px] font-semibold">
        {selected ? `${selected.label} · ${percentOf(selected)}` : idleLabel}
      </text>
      <text x={CX} y={CY - 2} textAnchor="middle" className="fill-ink-black text-[17px] font-bold">
        {selected ? money(selected.value) : idleValue}
      </text>
    </svg>
  );
}
