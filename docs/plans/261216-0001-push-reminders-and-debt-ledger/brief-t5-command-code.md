# Brief T5: Debt ledger UI

Use ck:cook to implement this task. If you do not have the `cook` skill, follow its workflow: plan, implement, compile, test, no mocks.

Work context: D:/AShiroru/ProgramCode/Project/Personal/MA6_Debt (current branch, do not create a worktree or switch branch). T1 is accepted; keep it as is.

## Goal
Support the new backend payer mode 2, `PartnerDuaTien`: a partner hands money to the user. Show every mode correctly.

## Files you own (modify only these)
- `frontend/src/features/transaction/`
- `frontend/src/features/debt/`
- `frontend/src/features/history/`
- `frontend/src/app/(dashboard)/wallets/dashboard/components/RecentHistoryPanel.tsx`
- `frontend/src/lib/i18n.ts`

## Read first
- `AGENTS.md`, `docs/docs/frontend/design-system.md`
- business rules table in `docs/plans/261216-0001-push-reminders-and-debt-ledger/plan.md`
- `backend/src/Application/Features/Transactions/TransactionLedger.cs` (read only)

## Rules (positive partner balance = partner owes the user)

| PayerMode | Wallet | Partner balance | Vietnamese label | English label |
|---|---|---|---|---|
| 0 ToiTra | -Total | +Debt | Tôi trả | I paid |
| 1 PartnerTra | 0 | -Debt | Họ trả hộ mình | They paid for me |
| 2 PartnerDuaTien | +Total | -Debt | Họ đưa tiền cho mình | They gave me money |

## Requirements
1. Add `PartnerDuaTien = 2` to both existing `PayerMode` enums. If one can simply re-export the other, do that instead of keeping two copies.
2. Quick debt form: three choices in the payer toggle, usable at 375px width. For mode 2 the debt amount always equals the total, so hide the debt input and send `debtAmount = total`. Switching back to another mode must not keep a stale hidden value. Any preview must use the table above.
3. `PartnerRepaymentDialog`: when the partner owes the user, the default and the partner-side button use mode 2, not mode 1. When the user owes the partner, keep mode 0. The projected balance must stay correct.
4. `DebtDialog` (editing a transaction): support mode 2, with debt equal to total. Saving an existing mode 2 transaction without changing the mode must keep mode 2.
5. History list, transaction detail and `RecentHistoryPanel`: show the right label and text for mode 2. It is not a bill, so do not say "total bill" or "you owe" when it is a repayment.
6. Mode 1 transactions now have `amount = 0`. Show their `totalAmount` with neutral styling and make clear the wallet did not change. Do not show a bare 0 and do not treat 0 as income. Old mode 1 rows with a positive amount must still display.
7. All copy goes through `i18n.ts` in both Vietnamese and English. No em or en dashes in UI copy. Vietnamese must have correct accents. Never show raw IDs.
8. Reuse existing components and styles. No new dependency.

## Acceptance criteria
- In `frontend`: `pnpm exec tsc --noEmit` exits 0.
- `pnpm exec eslint` on the files you changed has no new error compared with before your change. Do not fix unrelated old errors.
- A dev server is running on port 3000. Do not stop it and do not run `pnpm build`.
- List in your summary every place where a mode is displayed or sent, and what it does for modes 0, 1 and 2.

## Constraints
- YAGNI, KISS, DRY. Code and comments in English.
- Run GitNexus `impact` before editing a function or component, as `AGENTS.md` requires.
- Do not touch `backend/`. Do not create, edit or delete real transactions through the running app.
- The working tree has uncommitted changes from the user. Never revert, stash or discard them.
- No commit, no push, no `git stash`, `git reset` or `git checkout`. Do not read or print `.env*` files or secrets.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
