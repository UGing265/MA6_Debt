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
- Every balance-changing transaction stores `TotalAmount`, `DebtAmount`, `PartnerBalanceBefore` and `PartnerBalanceAfter`. Undo uses the stored before/after difference, and recomputes from the mode only when they are missing.
- Update and delete reverse the old effect and apply the new one in the same save. A partner change moves the debt from the old partner to the new one, independent of the wallet. Source: `UpdateTransactionCommandHandler.cs`, `DeleteTransactionCommandHandler.cs`.
- No silent balance mutation. A balance-changing operation changes the transaction row, the partner balance and its audit fields in one `SaveChangesAsync`, so a failure leaves nothing half-applied. Source: `QuickDeductCommandHandler.cs`, `CreateTransferCommandHandler.cs`.
- A wallet has no balance column: balance is the sum of its transactions' `Amount`. Editing or deleting a transaction therefore fixes the wallet by changing that row. Source: `Application/Features/Wallets/GetWallets/`.

## Old mode 1 rows

Rows saved before 2026-12-16 with `PayerMode = 1` can have a positive `Amount` (the old "partner hands money to me" semantics). They are kept as they are, never migrated, and code reads both forms.
- Stats never count a mode 1 row as income, whatever its amount. Source: `GetMonthlyStatsQueryHandler.cs`.
- Delete reverses the stored partner before/after, so old and new rows undo the same way.
- Update keeps the stored `Amount` unless mode or total changes. Editing a note, date or partner does not move the wallet. When the total changes on a mode 1 row with a positive `Amount` (a repayment, or an old row), the new `Amount` is `+Total`, so the money stays in the wallet (`TransactionLedger.ReceivedCash`). Source: `UpdateTransactionCommandHandler.cs`.

## What counts as spending and income

- Spending is a transaction with `Amount < 0`, counted as `abs(Amount)`. It includes the part a partner owes back. Source: `GetSpendingStats/`, `GetDailySpendingLimit/`.
- Income is `Amount > 0` excluding `PayerMode = 1`. Debt increase and debt decrease are partner balance changes, not income and not expense. Source: `GetMonthlyStats/GetMonthlyStatsQueryHandler.cs`.
- Cash adjustments and transfers have their own handlers (`CashAdjustment`, `Transfers`). They do not use payer modes.

## Time and locked months

- Business time is Vietnam time, UTC+7. Daily limit and spending stats use a fixed `AddHours(7)` (`GetDailySpendingLimitQueryHandler.cs`, `GetSpendingStatsQueryHandler.cs`), the reminder job a fixed UTC+7 offset (`ReminderService.cs`), and the month lock the `Asia/Ho_Chi_Minh` zone with a fixed UTC+7 fallback (`MonthLockPolicy.cs`).
- A transaction from a past month (UTC+7) is locked: update and delete throw `InvalidOperationException` (400). Source: `Application/Common/Locking/MonthLockPolicy.cs`, used by `UpdateTransactionCommandHandler.cs` and `DeleteTransactionCommandHandler.cs`.
- Stored dates are UTC. Convert at the edge, never in the middle of a calculation.

## Tests

Source: `backend/tests/Application.Tests/DebtLedgerTests.cs`, `LedgerWorld.cs`. Every change here keeps tests for: create, update and delete of both modes, a repayment that adds cash, an old mode 1 row with a positive amount, partner change, month lock, another user's data, and the monthly stats.

## Known gaps

- UTC+7 is repeated as a literal in several files with no shared helper. `GetMonthlyStatsQueryHandler.cs` groups months by UTC+7 (changed 2026-12-24) and leaves both legs of a wallet transfer (notes `Transfer to ` and `Transfer from `) out of income and expense.
