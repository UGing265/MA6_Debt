# Data Model

Source of truth: `backend/src/Domain/Entities/*.cs` (8 entities), the relations in `OnModelCreating` of `backend/src/Persistence/Data/ApplicationDbContext.cs`, and table and column names in `backend/src/Persistence/Migrations/ApplicationDbContextModelSnapshot.cs`. Naming comes from `UseSnakeCaseNamingConvention()`: tables are snake_case plurals, columns are snake_case. Ledger meaning of the money fields: [04-ledger-rules.md](04-ledger-rules.md). Migration workflow and rules: [02-persistence-and-migrations.md](02-persistence-and-migrations.md).

Common facts:

- Every primary key is `id`, type `uuid`.
- Every money column is `numeric` (balance, amount, total, debt amount, daily limit). Dates are `timestamp with time zone`, except the reminder fields (`date`, `time without time zone`).
- Every row is owned by a user, directly (`user_id`) or through its wallet. API access is always filtered by the JWT user, see [03-api-and-errors.md](03-api-and-errors.md).

## Diagram

```mermaid
erDiagram
    users ||--o{ wallets : "owns (cascade)"
    users ||--o{ debt_partners : "owns (cascade)"
    users ||--o{ transfers : "owns (cascade)"
    users ||--o{ push_subscriptions : "has (cascade)"
    users ||--o{ refresh_tokens : "has (cascade)"
    users ||--o{ password_reset_tokens : "has (cascade)"
    wallets ||--o{ wallets : "parent of (restrict)"
    wallets ||--o{ transactions : "holds (cascade)"
    wallets ||--o{ transfers : "from wallet (restrict)"
    wallets ||--o{ transfers : "to wallet (restrict)"
    debt_partners |o--o{ transactions : "tagged on (set null)"
```

`users.default_wallet_id` and `users.default_partner_id` are plain `uuid` columns with no foreign key, so they are not drawn. `transfers.source_transaction_id` and `transfers.destination_transaction_id` are also plain `uuid` columns with no foreign key.

## users

Table `users`. Entity `User`.

- `username`, `password_hash`: sign-in identity and the password hash. `name`, `email` are optional.
- `default_wallet_id`, `default_partner_id`: optional defaults for quick entry, no foreign key.
- `daily_spending_limit_enabled`, `daily_spending_limit_amount`: the daily spending limit, amount is nullable.
- `log_reminder_enabled`, `log_reminder_time`, `log_reminder_last_sent_on`: daily "log your spending" reminder. Defaults: off, 21:00.
- `debt_reminder_enabled`, `debt_reminder_day`, `debt_reminder_time`, `debt_reminder_last_sent_on`: weekly debt reminder. Defaults: off, Sunday (0), 09:00. See [05-push-and-reminders.md](05-push-and-reminders.md).
- Relations: owns wallets, debt partners, push subscriptions and transfers, all with Cascade. Refresh tokens and password reset tokens also cascade from the user.
- Indexes: none besides the primary key.
- Concurrency tokens: `log_reminder_last_sent_on` and `debt_reminder_last_sent_on` (`IsConcurrencyToken()`). They let two API instances claim the same reminder day without sending twice.

## wallets

Table `wallets`. Entity `Wallet`.

- `user_id`: owner. `name`, `description`: label. `parent_wallet_id`: optional parent wallet.
- Relations: user (Cascade). Parent to child wallets (Restrict), so a wallet with children cannot be deleted at database level. Transactions (Cascade). Sent and received transfers (Restrict), so a wallet with transfers cannot be deleted at database level.
- Indexes: `ix_wallets_user_id`, `ix_wallets_parent_wallet_id`.

## debt_partners

Table `debt_partners`. Entity `DebtPartner`.

- `user_id`: owner. `name`: partner name.
- `balance`: the current signed balance (positive means the partner owes the user). It is stored, not computed: creating, updating and deleting a transaction adds or subtracts its partner delta. Older databases called this column `InitialBalance`. See [04-ledger-rules.md](04-ledger-rules.md). A wallet balance is different: it has no column and is the sum of `transactions.amount`.
- `is_deleted`: soft delete flag. `DeleteDebtPartnerCommandHandler` sets it to true instead of removing the row.
- Query filter: `HasQueryFilter(dp => !dp.IsDeleted)`. Deleted partners are hidden from every query unless a query calls `IgnoreQueryFilters()`.
- Relations: user (Cascade). Transactions tagged with the partner: `transactions.partner_id` is `SetNull`, so a hard delete clears the tag and keeps the transaction.
- Indexes: `ix_debt_partners_user_id`.

## transactions

Table `transactions`. Entity `Transaction`. No `user_id`: the owner is the wallet's user.

- `wallet_id`: wallet the money moved in. `partner_id`: optional debt partner.
- `amount`: final signed amount applied to the wallet (negative is an expense).
- `transaction_date`: business date. `created_at`: insert time. `note`: free text.
- `payer_mode` (integer, nullable): 0 ToiTra, 1 PartnerTra. Null on rows from before the field existed.
- `total_amount`: original bill, always positive. `debt_amount`: the part that moves the partner balance.
- `partner_balance_before`, `partner_balance_after`: snapshot of the partner balance around this row, for audit.
- Relations: wallet (Cascade), partner (SetNull).
- Indexes: `ix_transactions_wallet_id`, `ix_transactions_partner_id`.

## transfers

Table `transfers`. Entity `Transfer`.

- `user_id`: owner. `from_wallet_id`, `to_wallet_id`: the two wallets. `amount`, `transfer_date`.
- `source_transaction_id`, `destination_transaction_id`: optional ids of the two linked transactions, no foreign key.
- Relations: user (Cascade), from wallet (Restrict), to wallet (Restrict).
- Indexes: `ix_transfers_user_id`, `ix_transfers_from_wallet_id`, `ix_transfers_to_wallet_id`.

## refresh_tokens

Table `refresh_tokens`. Entity `RefreshToken`.

- `user_id`: owner. `token_hash`: hash of the token, never the raw token. `family_id`: groups tokens from one sign-in, so a reused token can revoke the family.
- `expires_at`, `created_at`, `revoked_at` (nullable), `replaced_by_token_hash` (nullable, set on rotation).
- Relations: user (Cascade).
- Indexes: unique `ix_refresh_tokens_token_hash`, `ix_refresh_tokens_user_id`, `ix_refresh_tokens_family_id`.

## password_reset_tokens

Table `password_reset_tokens`. Entity `PasswordResetToken`.

- `user_id`: owner. `token`: reset token value. `expires_at`, `is_used`, `created_at`.
- Relations: user (Cascade).
- Indexes: unique `ix_password_reset_tokens_token`, `ix_password_reset_tokens_user_id`.

## push_subscriptions

Table `push_subscriptions`. Entity `PushSubscription`.

- `user_id`: owner. `endpoint`, `p256dh`, `auth`: browser web push data. `language`: `varchar(2)`, default `vi`. `created_at`, `last_seen_at`.
- Relations: user (Cascade).
- Indexes: unique `ix_push_subscriptions_endpoint`, `ix_push_subscriptions_user_id`.

## Delete behaviour summary

| Parent | Child | On delete |
| --- | --- | --- |
| users | wallets, debt_partners, transfers, push_subscriptions, refresh_tokens, password_reset_tokens | Cascade |
| wallets | transactions | Cascade |
| wallets | wallets (parent to child) | Restrict |
| wallets | transfers (from and to) | Restrict |
| debt_partners | transactions | SetNull |

## Migrations in order

Folder: `backend/src/Persistence/Migrations`. Each migration also has a `.Designer.cs` file, not listed. Eleven migrations in total.

| # | File | What it changed |
| --- | --- | --- |
| 1 | `20260208102938_InitialCreate.cs` | Created users, debt_partners, wallets, transactions and transfers (PascalCase names at that time) with their indexes and foreign keys. |
| 2 | `20260208103321_initDB.cs` | Empty `Up` and `Down`. No schema change. |
| 3 | `20260214092505_DebtPartnersSignedInitialBalanceDropType.cs` | Made the partner opening balance signed (Receivable positive, Payable negative) and dropped the `Type` column. |
| 4 | `20260214192826_ConvertToSnakeCaseAndRenameBalance.cs` | Renamed all tables, columns, keys and indexes to snake_case, and renamed `InitialBalance` to `balance`. |
| 5 | `20260215064000_AddUs03TransactionFields.cs` | Added `debt_amount`, `partner_balance_before`, `partner_balance_after`, `payer_mode`, `total_amount` to transactions, all nullable. |
| 6 | `20260221164624_transfer-wallet.cs` | Added `user_id` (indexed, foreign key to users, Cascade), `source_transaction_id` and `destination_transaction_id` to transfers. |
| 7 | `20260724211533_RefreshTokenTable.cs` | Created `refresh_tokens` with the unique token hash index. |
| 8 | `20260805173734_AddDailySpendingLimitToUsers.cs` | Added `daily_spending_limit_amount` and `daily_spending_limit_enabled` to users. |
| 9 | `20260806205335_AddPasswordResetTokensTable.cs` | Created `password_reset_tokens` with the unique token index. |
| 10 | `20260807023217_AddPushSubscriptions.cs` | Created `push_subscriptions` with the unique endpoint index. |
| 11 | `20261215175508_AddReminderSettings.cs` | Added the reminder columns (enabled, time, day, last sent on) to users and `language` to push_subscriptions. |

`ApplicationDbContextModelSnapshot.cs` is the current model and is generated, never edited by hand.

## How to recount

```bash
ls backend/src/Domain/Entities/*.cs | wc -l
ls backend/src/Persistence/Migrations/*.cs | grep -v Designer | grep -v Snapshot | wc -l
```
