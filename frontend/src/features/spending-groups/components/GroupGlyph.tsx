import { createElement } from "react";
import { AdjustmentIcon, groupIcon } from "../utils/palette";

/** Bare lucide glyph of a group, or the wallet adjustment glyph. */
export function GroupGlyph({ icon, adjustment, className }: { icon?: string | null; adjustment?: boolean; className?: string }) {
  return createElement(adjustment ? AdjustmentIcon : groupIcon(icon), { className, "aria-hidden": true });
}
