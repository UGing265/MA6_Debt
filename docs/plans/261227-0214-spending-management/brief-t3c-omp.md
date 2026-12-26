# T3c: two small fixes

Same rules and owned files as `brief-t3-omp.md`. No browser needed.

1. The balance input in `MobileAdjustBalanceSheet.tsx` and `AdjustBalanceDialog.tsx` has no `inputMode`, so a phone opens the letter keyboard. Add `inputMode="numeric"` and `autoComplete="off"` to both.
2. Transaction detail of a balance adjustment, mobile and web: hide the type row that says "Chi" or "Nhận". The title already says "Điều chỉnh ví".

Run `npx --no-install tsc --noEmit` and eslint on the changed files. End with the Status line.
