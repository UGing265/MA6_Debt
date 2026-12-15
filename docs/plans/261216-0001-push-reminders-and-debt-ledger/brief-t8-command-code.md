# Brief T8 (frontend): one thousands separator

The user chose the comma (`300,000`) everywhere, in both languages. T5b is accepted. Same constraints as before.

Only these three inputs still use `vi-VN` for money and show `300.000`. Use `toLocaleString("en-US")` like the rest of the app:
1. `frontend/src/features/transaction/components/QuickDebt/AmountInput.tsx`
2. `frontend/src/features/transaction/components/QuickDebt/DebtAmountInput.tsx`
3. `frontend/src/app/(dashboard)/profile/page.tsx` (daily limit input)

- Remove `locale` from `useLanguage()` only where it becomes unused. `profile/page.tsx` still needs it for the language switch.
- Do not change parsing, dates (`dateLocale`) or anything else.
- Add one rule line to `docs/systemmd/frontend/03-design-system.md`: money always uses a comma as thousands separator in both languages, with `formatVnd` in `frontend/src/lib/utils.ts` as the source for display.

Acceptance: no `"vi-VN"` left in a money format, `pnpm exec tsc --noEmit` exits 0, no new eslint error in the three files. Run GitNexus `impact` first. No commit, push, stash, reset or checkout. Do not stop the dev server.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
