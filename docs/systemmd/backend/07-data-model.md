# Data Model

Source of truth: `backend/src/Domain/Entities/*.cs` (11 entity classes plus the `ActivityType` enum), the relations in `OnModelCreating` of `backend/src/Persistence/Data/ApplicationDbContext.cs`, and table and column names in `backend/src/Persistence/Migrations/ApplicationDbContextModelSnapshot.cs`. Naming comes from `UseSnakeCaseNamingConvention()`: tables are snake_case plurals, columns are snake_case. Ledger meaning of the money fields: [04-ledger-rules.md](04-ledger-rules.md). Migration workflow and rules: [02-persistence-and-migrations.md](02-persistence-and-migrations.md).

Common facts:

- Every primary key is `id`, type `uuid`.
- Every money column is `numeric` (balance, amount, total, debt amount, daily limit). Dates are `timestamp with time zone`, except the reminder fields (`date`, `time without time zone`).
- Every row is owned by a user, directly (`user_id`) or through its wallet. User endpoints filter by the JWT user. Admin endpoints are restricted to `is_admin` accounts and may read across users, see [03-api-and-errors.md](03-api-and-errors.md).

## Diagram

```mermaid
erDiagram
    users ||--o{ wallets : "owns (cascade)"
    users ||--o{ debt_partners : "owns (cascade)"
    users ||--o{ transfers : "owns (cascade)"
    users ||--o{ push_subscriptions : "has (cascade)"
    users ||--o{ refresh_tokens : "has (cascade)"
    users ||--o{ password_reset_tokens : "has (cascade)"
    users ||--o{ spending_big_groups : "owns (cascade)"
    users ||--o{ spending_groups : "owns (cascade)"
    users ||--o{ activity_logs : "has (cascade)"
    spending_big_groups ||--o{ spending_groups : "has (cascade)"
    wallets ||--o{ wallets : "parent of (restrict)"
    wallets ||--o{ transactions : "holds (cascade)"
    wallets ||--o{ transfers : "from wallet (restrict)"
    wallets ||--o{ transfers : "to wallet (restrict)"
    debt_partners |o--o{ transactions : "tagged on (set null)"
    spending_groups |o--o{ transactions : "grouped on (set null)"
```

`users.default_wallet_id` and `users.default_partner_id` are plain `uuid` columns with no foreign key, so they are not drawn. `transfers.source_transaction_id` and `transfers.destination_transaction_id` are also plain `uuid` columns with no foreign key.

## users

Table `users`. Entity `User`.

- `username`, `password_hash`: sign-in identity and the password hash. `name`, `email` are optional.
- `default_wallet_id`, `default_partner_id`: optional defaults for quick entry, no foreign key.
- `daily_spending_limit_enabled`, `daily_spending_limit_amount`: the daily spending limit, amount is nullable.
- `log_reminder_enabled`, `log_reminder_time`, `log_reminder_last_sent_on`: daily "log your spending" reminder. Defaults: off, 21:00.
- `debt_reminder_enabled`, `debt_reminder_day`, `debt_reminder_time`, `debt_reminder_last_sent_on`: weekly debt reminder. Defaults: off, Sunday (0), 09:00. See [05-push-and-reminders.md](05-push-and-reminders.md).
- `is_admin`: boolean, default false. Adds the Admin policy and keeps the account out of the admin user list and counts. Admin accounts are meant to own no wallets; `AdminBootstrap` only marks an account with no wallets. See [03-api-and-errors.md](03-api-and-errors.md).
- `locked_at`: nullable timestamp. Set while an admin has locked the account. A locked account gets 401 on every authenticated request, cannot log in or refresh and is skipped by reminders.
- `last_seen_at`: nullable timestamp, written on authenticated requests at most once per minute and on every presence call.
- `last_seen_page`: nullable `varchar(20)`, one of the page keys from `POST /api/presence`.
- `last_seen_device`: nullable `varchar(20)`, `mobile`, `tablet` or `desktop`.
- Relations: owns wallets, debt partners, push subscriptions, transfers, spending big groups and spending groups, all with Cascade. Refresh tokens, password reset tokens and activity logs also cascade from the user.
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
- `spending_group_id`: nullable foreign key to `spending_groups`. `SetNull` on delete. Only spending rows keep a value. The API response adds the group name, icon and the color index of its big group through `TransactionGroupInfo.FillAsync`.
- `is_balance_adjustment`: boolean, default false. Marks a wallet balance correction. The row still counts in the wallet balance and is left out of spending and income. See [04-ledger-rules.md](04-ledger-rules.md).
- Relations: wallet (Cascade), partner (SetNull), spending group (SetNull).
- Indexes: `ix_transactions_wallet_id`, `ix_transactions_partner_id`, `ix_transactions_spending_group_id`.

## spending_big_groups

Table `spending_big_groups`. Entity `SpendingBigGroup`.

- `user_id`: owner. `name`: `varchar(40)`. `color`: integer palette index 0 to 5, the web app maps it to a color.
- `counts_toward_daily_limit`: boolean. A false value leaves the spending in this big group out of the daily limit.
- `is_archived`: boolean. Archive replaces delete, so old transactions keep their group.
- `sort_order`, `created_at`: display order fallback and creation time.
- Relations: user (Cascade), groups (Cascade through `spending_groups.big_group_id`).
- Indexes: unique `ix_spending_big_groups_user_id_name` on (`user_id`, `name`).
- Rows are created by `SpendingGroupRules.EnsureDefaultsAsync` on the first `GET /api/spendinggroups`, not by the migration. The code allows archiving every big group, including the last active one.

## spending_groups

Table `spending_groups`. Entity `SpendingGroup`.

- `user_id`: owner. `big_group_id`: parent big group. `name`: `varchar(40)`. `icon`: `varchar(20)`, an icon key the web app maps to a glyph.
- `is_archived`: boolean. Archive replaces delete.
- `sort_order`, `created_at`: display order fallback and creation time.
- Relations: user (Cascade), big group (Cascade). Transactions (SetNull through `transactions.spending_group_id`).
- Indexes: unique `ix_spending_groups_user_id_name` on (`user_id`, `name`), `ix_spending_groups_big_group_id`.

## activity_logs

Table `activity_logs`. Entity `ActivityLog`.

- `user_id`: the user who did the thing. `type`: `varchar(20)`, stored as the `ActivityType` enum name: `Login`, `Logout`, `Write`, `View`, `Locked`, `Unlocked`.
- `device`: nullable `varchar(20)`, `mobile`, `tablet` or `desktop`. `page`: nullable `varchar(20)`, page key on `view` rows only. `created_at`: timestamp.
- No money, amount, note, wallet name or partner name is stored. Admin reads join the user name from `users`.
- Relations: user (Cascade).
- Indexes: `ix_activity_logs_created_at`, `ix_activity_logs_user_id_created_at` on (`user_id`, `created_at`).
- Rows older than 30 days are deleted by `ActivityLogCleanup.DeleteOldAsync`, called by the reminder background loop. See [01-architecture-layers.md](01-architecture-layers.md), `ActivityLogging.KeepDays`.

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
| users | wallets, debt_partners, transfers, push_subscriptions, refresh_tokens, password_reset_tokens, spending_big_groups, spending_groups, activity_logs | Cascade |
| wallets | transactions | Cascade |
| wallets | wallets (parent to child) | Restrict |
| wallets | transfers (from and to) | Restrict |
| debt_partners | transactions | SetNull |
| spending_big_groups | spending_groups | Cascade |
| spending_groups | transactions | SetNull |

## Migrations in order

Folder: `backend/src/Persistence/Migrations`. Each migration also has a `.Designer.cs` file, not listed. Twelve migrations in total.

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
| 12 | `20261226203753_AddSpendingGroupsAndAdmin.cs` | Created `spending_big_groups`, `spending_groups` and `activity_logs` with their indexes and foreign keys. Added `is_admin`, `locked_at`, `last_seen_at`, `last_seen_page` and `last_seen_device` to users. Added `spending_group_id` (indexed, foreign key SetNull) and `is_balance_adjustment` to transactions. |

`ApplicationDbContextModelSnapshot.cs` is the current model and is generated, never edited by hand.

## How to recount

```bash
ls backend/src/Domain/Entities/*.cs | grep -v ActivityType.cs | wc -l
ls backend/src/Persistence/Migrations/*.cs | grep -v Designer | grep -v Snapshot | wc -l
```
