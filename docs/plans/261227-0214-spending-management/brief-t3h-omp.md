# T3h: wallet adjust difference in green, red or grey

Same rules as `brief-t3-omp.md`. Run GitNexus impact before editing. No commit, no browser needed, do not touch port 3000.
Owned files: `useAdjustBalance.ts`, `AdjustBalanceDialog.tsx`, `MobileAdjustBalanceSheet.tsx`, the `walletAdjust` keys in `i18n.ts`.

The owner did not understand "Nhiều hơn app 10,000 đ" and wants the difference readable at a glance: green, red, or grey when equal.

1. Text, vi: `more` = "Cộng thêm {amount}", `less` = "Trừ bớt {amount}", `exact` = "Đã khớp". en: "Add {amount}", "Subtract {amount}", "Matches".
2. The hook also returns a tone: `up`, `down` or `same`. Both pills share one tone to class map (one place, no copy):
   - up: `mint-soft` background, `money-green` text, Lucide `Plus` icon
   - down: `support-red` at 10% background, a red text with at least 4.5:1 contrast on it (use the app's existing red text class), Lucide `Minus` icon
   - same: `bg-gray-100`, `text-pencil-gray`, Lucide `Check` icon
   Icons are `aria-hidden`, so meaning never depends on color alone.
3. Pill text 15px semibold, `tabular-nums`. The pill row keeps a fixed height, so nothing moves when the pill appears.
4. Keep `data-testid="adjust-balance-input"`. Add `data-testid="adjust-balance-diff"` with `data-tone` on both pills. No other behaviour change.

Run `npx --no-install tsc --noEmit` and eslint on the changed files. End with the Status line.
