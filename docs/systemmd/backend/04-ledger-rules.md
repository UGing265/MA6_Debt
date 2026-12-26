# Ledger Rules

How a transaction moves a wallet and a partner balance. The user's rule comes first: **do not add concepts or choices to the ledger UI just to be more exact.** Wallets are deliberately approximate, a wallet may go negative, and money paid out counts as spending even when a partner owes part of it.

## Payer modes

There are exactly two. Source: `enum PayerMode` in `backend/src/Application/Features/Transactions/TransactionDto.cs`.

| Value | Name | UI label (vi / en) | Wallet `Amount` | Partner balance |
|---|---|---|---|---|
| 0 | `ToiTra` | Tôi trả / I paid | `-Total` | `+DebtAmount` (partner owes me more) |
| 1 | `PartnerTra` | Họ trả / They paid | `0`, or `+Total` when `IsRepayment` | `-DebtAmount` (partner owes me less) |

- Positive partner balance means the partner owes the user. Negative means the user owes the partner.
- `PartnerTra` covers both cases: a partner paid a bill for me, or a partner paid me back. Both lower what they owe me, or raise what I owe them. Neither is income.
- A bill the partner paid leaves the wallet unchanged. A repayment (`IsRepayment: true` on `POST /api/transactions/quick-deduct`, sent by the repay dialog and the mobile repay sheet) puts the money into the wallet: `Amount = +Total`. The flag is ignored for `ToiTra`, which already takes the total out of the wallet. Changed 2026-12-22: before, a repayment left the wallet unchanged.
- `PartnerTra` needs a partner, explicit or the user's default. A `DebtAmount` above 0 needs one too. `ToiTra` without debt may have none. Source: `QuickDeductValidator.cs`.
- Other values are rejected by validators, so a payer mode of 2 or higher is invalid. Source: `IsInEnum()` in `QuickDeductValidator.cs`, `UpdateTransactionValidator.cs`.

## One place for balance math

- `TransactionLedger` is the only code that decides the wallet delta and the partner delta of a mode: `WalletDelta`, `PartnerDelta`, `OriginalPartnerDelta`, `ReceivedCash`. Create, update and delete all call it. Never repeat a `switch` on `PayerMode` elsewhere. Source: `backend/src/Application/Features/Transactions/TransactionLedger.cs`.
- Every transaction that moves a partner balance or records a payer mode stores `TotalAmount`, `DebtAmount`, `PartnerBalanceBefore` and `PartnerBalanceAfter`. A plain cash adjustment and a balance adjustment row leave those fields null. Undo uses the stored before/after difference, and recomputes from the mode only when they are missing.
- Update and delete reverse the old effect and apply the new one in the same save. A partner change moves the debt from the old partner to the new one, independent of the wallet. Source: `UpdateTransactionCommandHandler.cs`, `DeleteTransactionCommandHandler.cs`.
- No silent balance mutation. An operation that changes a partner balance changes the transaction row, the partner balance and its audit fields in one `SaveChangesAsync`, so a failure leaves nothing half-applied. Source: `QuickDeductCommandHandler.cs`, `CreateTransferCommandHandler.cs`.
- A wallet has no balance column: balance is the sum of its transactions' `Amount`. Editing or deleting a transaction therefore fixes the wallet by changing that row. Source: `Application/Features/Wallets/GetWallets/`.

## Old mode 1 rows

Rows saved before 2026-12-16 with `PayerMode = 1` can have a positive `Amount` (the old "partner hands money to me" semantics). They are kept as they are, never migrated, and code reads both forms.
- Stats never count a mode 1 row as income, whatever its amount. Source: `GetMonthlyStatsQueryHandler.cs`.
- Delete reverses the stored partner before/after, so old and new rows undo the same way.
- Update keeps the stored `Amount` unless mode or total changes. Editing a note, date or partner does not move the wallet. When the total changes on a mode 1 row with a positive `Amount` (a repayment, or an old row), the new `Amount` is `+Total`, so the money stays in the wallet (`TransactionLedger.ReceivedCash`). Source: `UpdateTransactionCommandHandler.cs`.

## What counts as spending and income

- `SpendingRules` is the one definition used by the daily limit, the spending chart, monthly stats and the by-group stats. Source: `backend/src/Application/Features/Transactions/SpendingRules.cs`.
- Spending (`IsSpending`): `Amount < 0`, the note does not start with `Transfer to ` (case-insensitive), and `IsBalanceAdjustment` is false. It is counted as `abs(Amount)` and includes the part a partner owes back. Source: `GetSpendingStatsQueryHandler.cs`, `GetDailySpendingLimitQueryHandler.cs`, `GetMonthlyStatsQueryHandler.cs`, `GetSpendingByGroupQueryHandler.cs`.
- Transfer legs (`IsTransferLeg`): the note starts with `Transfer to ` or `Transfer from ` (case-insensitive). Monthly stats removes both legs before income and spending. Spending stats and by-group stats only load negative rows, so the outgoing leg is already excluded by `IsSpending`.
- Income (`IsIncome`): `Amount > 0`, `PayerMode` is not `PartnerTra`, and `IsBalanceAdjustment` is false. Monthly stats removes both transfer legs before calling it. Debt increase and debt decrease are partner balance changes, not income and not expense. Source: `GetMonthlyStatsQueryHandler.cs`.
- Adjustment spending (`IsAdjustmentSpending`): `Amount < 0`, not a transfer leg, and `IsBalanceAdjustment` is true. The by-group stats report this part as `adjustmentTotal`, outside `total`. Source: `GetSpendingByGroupQueryHandler.cs`.
- A row may take a spending group (`CanHaveGroup`) when `Amount < 0` and it is not a transfer leg. Source: `ChangeSpendingGroupCommandHandler.cs`, `QuickDeductCommandHandler.cs`, `CreateCashAdjustmentCommandHandler.cs`.
- Cash adjustments and transfers have their own handlers (`CashAdjustment`, `Transfers`) and do not use payer modes. A cash adjustment may carry a group when it is a debit.

## Wallet balance adjustments

- `POST /api/wallets/{id}/adjust-balance` takes `ActualBalance`. `AdjustBalanceCommandHandler` sums the wallet's rows as `previousBalance`, computes `difference = ActualBalance - previousBalance`, and returns `previousBalance`, `newBalance` and `difference`.
- When the difference is not 0 it adds one `Transaction` row with `Amount = difference` and `IsBalanceAdjustment = true`. It has no partner, group or note. When the difference is 0 it adds no row. Source: `backend/src/Application/Features/Wallets/AdjustBalance/AdjustBalanceCommandHandler.cs`.
- `PUT /api/transactions/{id}/balance-adjustment` sets or clears the flag on an existing row. Setting it to true is rejected when the row has a partner or is a transfer leg. It never changes a wallet or partner balance. Source: `SetBalanceAdjustmentCommandHandler.cs`.
- `PUT /api/transactions/{id}/spending-group` sets or clears the group of a spending row. It never changes a wallet or partner balance. Source: `ChangeSpendingGroupCommandHandler.cs`.
- A balance adjustment changes the wallet balance like any other row (wallet balance is the row sum) and is neither spending nor income. `SpendingRules.IsSpending`, `IsIncome`, `GetDailySpendingLimitQueryHandler` and the by-group stats all leave it out of spending and income. The by-group stats count it separately as `adjustmentTotal`.
- Group and flag changes do not check `MonthLockPolicy`, so they work in a locked month. Update and delete of a transaction still lock past months. Source: `ChangeSpendingGroupCommandHandler.cs`, `SetBalanceAdjustmentCommandHandler.cs`, `MonthLockPolicy.cs`.

## Daily spending limit

- The day is the current day in UTC+7. Source: `GetDailySpendingLimitQueryHandler.cs`.
- Counted rows: `Amount < 0`, not `IsBalanceAdjustment`, the note does not start with `Transfer to ` using a case-sensitive ordinal match, and the row's group does not belong to a big group with `CountsTowardDailyLimit = false`.
- Ungrouped spending counts. Spending whose group is gone counts as ungrouped. Spending in an archived group still follows its big group's `CountsTowardDailyLimit` value.
- The limit comes from `User.DailySpendingLimitAmount` when `DailySpendingLimitEnabled`. The reply has `spentAmount`, `remainingAmount` or `overAmount`.

## Time and locked months

- Business time is Vietnam time, UTC+7. The daily limit, spending stats, monthly stats and by-group stats use a fixed `AddHours(7)` (`GetDailySpendingLimitQueryHandler.cs`, `GetSpendingStatsQueryHandler.cs`, `GetMonthlyStatsQueryHandler.cs`, `GetSpendingByGroupQueryHandler.cs`). The reminder job uses a fixed UTC+7 offset (`ReminderService.cs`). The month lock uses the `Asia/Ho_Chi_Minh` zone with a fixed UTC+7 fallback (`MonthLockPolicy.cs`).
- A transaction from a past month (UTC+7) is locked: update and delete throw `InvalidOperationException` (400). Source: `MonthLockPolicy.cs`, used by `UpdateTransactionCommandHandler.cs` and `DeleteTransactionCommandHandler.cs`.
- Group changes, group assignment and the balance adjustment flag do not check the month lock and work in a locked month.
- Stored dates are UTC. Convert at the edge, never in the middle of a calculation.

## Tests

Source: `backend/tests/Application.Tests/DebtLedgerTests.cs`, `SpendingStatsRulesTests.cs`, `StatsPinTests.cs`, `SpendingGroupTests.cs`, `LedgerWorld.cs`. Every change here keeps tests for: create, update and delete of both modes, a repayment that adds cash, an old mode 1 row with a positive amount, partner change, month lock, another user's data, pinned stats numbers, balance adjustments, the daily limit with groups, by-group UTC+7 edges and a group change in a locked month.

## Known gaps

- UTC+7 is repeated as a literal in several files with no shared helper. `GetDailySpendingLimitQueryHandler.cs` keeps a local `IsCountedSpending` with a case-sensitive `Transfer to ` match, while `SpendingRules` matches ignoring case. The difference is deliberate so old daily limit numbers do not change. `GetMonthlyStatsQueryHandler.cs` leaves both wallet transfer legs out of income and expense before it applies `SpendingRules`.
- `SpendingRules.CanHaveGroup` does not exclude rows flagged as balance adjustments, so the backend accepts a group on such a row while the web detail hides the group control for it.
