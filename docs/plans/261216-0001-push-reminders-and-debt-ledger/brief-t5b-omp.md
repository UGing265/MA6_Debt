# Brief T5b (backend): remove payer mode 2

The user decided that a partner paying a bill and a partner handing over cash are ONE concept. Payer mode 2 (`PartnerDuaTien`) goes away completely. Same repo, branch and constraints as before. T6 is being edited by another worker in `frontend/`: do not touch `frontend/`.

Files you own: `backend/src/Application/Features/Transactions/`, `backend/src/API/Contracts/Transactions/`, `backend/src/Domain/Entities/Transaction.cs` (comments), `backend/tests/`, and `docs/plans/261216-0001-push-reminders-and-debt-ledger/migration-preview/`.

## Rules (positive partner balance = partner owes the user)
| PayerMode | Wallet | Partner balance | Spending | Income |
|---|---|---|---|---|
| 0 ToiTra | -Total | +Debt | Total | 0 |
| 1 PartnerTra | 0 | -Debt | 0 | 0 |

## Requirements
1. Remove `PartnerDuaTien` from the enum, `TransactionLedger`, validators, messages, comments and tests. Value 2 must be rejected by validation on create and update.
2. Old rows: before this branch, creating a mode 1 transaction stored `Amount = +Total` and raised the wallet. These rows stay in the database and are not migrated.
   - `GetMonthlyStats`: mode 1 is never income, including old rows with a positive amount.
   - Deleting an old row must reverse exactly what was stored.
   - Editing only the note, date or partner, or saving with the same mode and total, must keep the stored `Amount`, so the wallet does not move. Recompute the wallet effect only when mode or total really changes.
3. `DebtDecrease`: mode 1 now also covers repayments, so count `max(0, Before) - max(0, After)` for mode 1.
4. Keep the partner-change fix, the delete fix and all T4 work.
5. Migration preview: the data migration is cancelled. Delete the `ConvertPartnerRepayments...` files from `migration-preview/` and regenerate `up.sql`, `down.sql` and the snapshot for `AddReminderSettings` only, using the same copy outside the repo and the same safety rules as `brief-t4b-omp.md`.

## Acceptance
- Tests cover requirements 1 to 3, including old rows with a positive amount. `dotnet test backend/tests/Application.Tests` passes.
- Build the API with `-o` to a temp folder, never `backend/src/API/bin`.
- `grep -rni "DuaTien" backend` finds nothing. Nothing new under `Persistence/Migrations`. No database access.
- Run GitNexus `impact` before editing symbols. No commit, push, stash, reset or checkout. No secrets.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
