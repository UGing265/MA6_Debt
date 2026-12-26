import { cn } from "@/lib/utils";
import { groupColor } from "../utils/palette";
import { GroupGlyph } from "./GroupGlyph";

interface GroupIconProps {
  /** Icon key of the group. Omit with `adjustment` for the wallet adjustment glyph. */
  icon?: string | null;
  /** Big group color index. */
  color?: number | null;
  adjustment?: boolean;
  className?: string;
}

/** Round tinted badge with the group glyph. Decorative: the name always sits next to it. */
export function GroupIcon({ icon, color, adjustment, className }: GroupIconProps) {
  const tint = groupColor(adjustment ? null : color);
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-9 flex-none items-center justify-center rounded-full", className)}
      style={{ backgroundColor: `${tint}1F`, color: tint }}
    >
      <GroupGlyph icon={icon} adjustment={adjustment} className="size-[18px]" />
    </span>
  );
}
