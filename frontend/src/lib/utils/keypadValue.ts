interface KeypadOptions {
  /** True when the next digit replaces the current value (first key after opening). */
  fresh: boolean;
  max: number;
}

/** Pure reducer for the on-screen keypad: keys are "0".."9", "000" and "del". */
export function applyKeypadKey(value: number, key: string, opts: KeypadOptions): number {
  if (key === "del") return Math.floor(value / 10);
  if (!/^\d+$/.test(key)) return value;
  const base = opts.fresh || value === 0 ? "" : String(value);
  const next = Number(base + key);
  return next > opts.max ? value : next;
}
