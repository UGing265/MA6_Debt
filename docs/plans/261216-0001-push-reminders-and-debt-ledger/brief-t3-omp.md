# Brief T3: Debt ledger backend

Use ck:cook to implement this task. If you do not have the `cook` skill, follow its workflow: plan, implement, compile, test.

Work context: D:/AShiroru/ProgramCode/Project/Personal/MA6_Debt (current branch, do not create a worktree or switch branch). T2 is accepted; keep it as is.

## Goal
Create, update and delete must give the same wallet and partner balances for the same transaction. Add a third payer mode for money a partner hands to the user.

## Files you own (modify or create only these)
- `backend/src/Application/Features/Transactions/`
- `backend/src/API/Contracts/Transactions/`
- `backend/src/API/Controllers/TransactionsController.cs` (only if the new mode needs it)
- `backend/src/Domain/Entities/Transaction.cs` (doc comments only, no schema change)
- `backend/tests/Application.Tests/`

## Read first
- `AGENTS.md`, `docs/docs/backend/design-system.md`
- business rules table and section T3 of `docs/plans/261216-0001-push-reminders-and-debt-ledger/plan.md`

## Rules (positive partner balance = partner owes the user)

| PayerMode | Wallet | Partner balance | Expense | Income |
|---|---|---|---|---|
| 0 ToiTra (user pays) | -Total | +DebtAmount | +Total | 0 |
| 1 PartnerTra (partner pays a bill for the user) | 0 | -DebtAmount | 0 | 0 |
| 2 new (partner hands money to the user) | +Total | -DebtAmount | 0 | 0 |

## Requirements
1. Add enum value 2 with a clear name that fits the existing ones, and document it.
2. Put the wallet delta and partner delta in one shared place. QuickDeduct, UpdateTransaction and DeleteTransaction all use it. No duplicated switch statements.
3. Today QuickDeduct adds Total to the wallet for mode 1, while UpdateTransaction sets it to 0. After this task both give 0.
4. Undoing an old transaction (on update or delete) must use the values stored on that transaction: its `Amount` for the wallet and its partner before/after balances. Old mode 1 rows have `Amount = +Total`, so recomputing from the mode would corrupt the wallet. Use the formula only when the before/after balances are missing.
5. That fallback formula in DeleteTransaction, `-(total - debt)` for mode 1, is wrong. It must be `-debt`.
6. Validators: mode 2 requires a partner and a DebtAmount above 0, like mode 1 where applicable. Keep the other existing rules. Reject unknown enum values on create and update. Fix messages that name only two modes.
7. GetMonthlyStats: Income excludes mode 2. DebtDecrease counts only mode 2, and only the part that lowers what the partner owed the user: `max(0, Before) - max(0, After)`, never below 0. Leave Expense and DebtIncrease as they are.
8. Keep every query scoped to the current user.

## Tests (EF InMemory is fine; if a handler needs a real transaction, configure the test context for it, do not change production code for the tests)
- Create, update and delete for all 3 modes, checking wallet and partner balance. Creating then updating with the same values changes nothing. Creating then deleting restores both balances.
- Changing mode on update, for example 1 to 2 and 0 to 2.
- An old mode 1 row with `Amount = +Total`: delete and update both undo the stored amount correctly.
- The delete fallback with missing before/after balances, Total 100000 and DebtAmount 60000.
- Partial repayment: balance +300000, mode 2 with 200000 leaves +100000.
- Monthly stats: mode 1 gives Income 0 and DebtDecrease 0; mode 2 repayment of 200000 gives Income 0 and DebtDecrease 200000; repaying more than owed counts only the owed part.
- Another user cannot update or delete the transaction, and their data does not enter the stats.

## Acceptance criteria
- `dotnet test backend/tests/Application.Tests` exits 0, including the T2 tests.
- The API compiles. The user is running `API.exe` right now for a phone test. Never stop it and never build into `backend/src/API/bin`: use `dotnet build backend/src/API/API.csproj -o <a folder in your temp directory>`.

## Constraints
- YAGNI, KISS, DRY. No schema change, no migration, no data fix (that is T4).
- Code and comments in English.
- Run GitNexus `impact` before editing a symbol, as `AGENTS.md` requires, and report HIGH or CRITICAL risk in your summary.
- Another worker is editing `frontend/`. Do not touch it.
- The working tree has uncommitted changes from the user. Never revert, stash or discard them.
- No commit, no push, no `git stash`, `git reset` or `git checkout`. Do not read or print `appsettings*.json`, `.env*` files or secrets.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
