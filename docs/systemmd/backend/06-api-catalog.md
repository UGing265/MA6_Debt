# API Catalog

Every HTTP endpoint in `backend/src/API/Controllers/*.cs`. Total: 41 actions in 7 controllers. Routes are `api/[controller]` (case-insensitive), so `DebtPartnersController` is `/api/debtpartners`. Route, error and validation rules: [03-api-and-errors.md](03-api-and-errors.md). Balance meaning of `PayerMode`: [04-ledger-rules.md](04-ledger-rules.md).

Conventions for all tables:

- Auth "signed in" means class-level `[Authorize]`. Only `AuthController` has no `[Authorize]`, and no action in the project uses `[AllowAnonymous]`, so every `/api/auth/*` action is anonymous.
- "JWT sub" means the action reads the user id from the `sub` claim through the private `GetCurrentUserId()` and puts it in `UserId` of the command or query. The client never sends it. A bad claim throws `UnauthorizedAccessException`.
- Every signed-in action can also answer 401 (declared with `[ProducesResponseType]`). Business and validation failures use the error shape below.
- Names in the Application column are classes under `backend/src/Application/Features/`. Request classes named in the body column live in `backend/src/API/Contracts/` or next to the command.
- Success status is the one declared by `[ProducesResponseType]` and returned by the action.

## Auth (6)

Sign-in, session cookies, registration and password reset. Login and refresh set the access and refresh token cookies, logout and a failed refresh clear them.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | Sign in, set auth cookies | anonymous | `LoginCommand` | body `LoginRequest`: `Username`, `Password` | 200 `LoginResponse` |
| POST | `/api/auth/refresh` | Rotate tokens from a refresh token | anonymous | `RefreshCommand` | body `RefreshCommand` (optional): `RefreshToken`. If empty, the refresh cookie is used. Neither present or not authorized: 401 | 200 `RefreshResponse` |
| POST | `/api/auth/logout` | Revoke the refresh token, clear cookies | anonymous | `LogoutCommand` | no body. Token is read from the refresh cookie | 204 |
| POST | `/api/auth/register` | Create an account | anonymous | `RegisterCommand` | body `RegisterRequest`: `Username`, `Password`, `Name`, optional `Email` | 200 `RegisterResponse` |
| POST | `/api/auth/forgot-password` | Start a password reset | anonymous | `ForgotPasswordCommand` | body `ForgotPasswordRequest`: `EmailOrUsername` | 200 `ForgotPasswordResponse` |
| POST | `/api/auth/reset-password` | Set a new password with a reset token | anonymous | `ResetPasswordCommand` | body `ResetPasswordRequest`: `Token`, `NewPassword`. `Success = false` answers 400 with `ResetPasswordResponse` | 200 `ResetPasswordResponse` |

## DebtPartners (5)

People the user owes or is owed by. Delete is a soft delete (see [07-data-model.md](07-data-model.md)).

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/debtpartners` | Create a partner | signed in, JWT sub | `CreateDebtPartnerCommand` | body is the command: `Name`, `Balance` (signed starting balance) | 201 `DebtPartnerDto` |
| GET | `/api/debtpartners` | List the user's partners | signed in, JWT sub | `GetDebtPartnersQuery` | none | 200 list of `DebtPartnerDto` |
| GET | `/api/debtpartners/{id}` | Read one partner | signed in, JWT sub | `GetDebtPartnerByIdQuery` | route `id` (guid) | 200 `DebtPartnerDto` |
| PUT | `/api/debtpartners/{id}` | Rename, or overwrite the current balance | signed in, JWT sub | `UpdateDebtPartnerCommand` | route `id`, body: `Name`, `Balance` | 200 `DebtPartnerDto` |
| DELETE | `/api/debtpartners/{id}` | Remove a partner | signed in, JWT sub | `DeleteDebtPartnerCommand` | route `id` | 204 |

## Push (4)

Web push subscription for the reminders described in [05-push-and-reminders.md](05-push-and-reminders.md).

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/push/public-key` | VAPID public key for the browser | signed in | `GetPushPublicKeyQuery` | none | 200 `PushPublicKeyResponse`: `PublicKey` |
| POST | `/api/push/subscribe` | Save or update this browser's subscription | signed in, JWT sub | `SubscribePushCommand` | body `PushSubscriptionRequest`: `Endpoint`, `Keys.P256dh`, `Keys.Auth`, optional `Language` | 204 |
| DELETE | `/api/push/subscribe` | Remove a subscription | signed in, JWT sub | `UnsubscribePushCommand` | body `PushUnsubscribeRequest`: `Endpoint` | 204 |
| POST | `/api/push/test` | Send a test notification to the user | signed in, JWT sub | `SendTestPushCommand` | none | 204 |

## Transactions (9)

Money movements on wallets, with optional debt against a partner, plus stats.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/transactions/quick-deduct` | Record a spend, optionally with debt | signed in, JWT sub | `QuickDeductCommand` | body `QuickDeductRequest`: `WalletId?`, `PartnerId?`, `PayerMode`, `Total`, `DebtAmount?`, `Note?`, `TransactionDate?` | 201 `QuickDeductResponse` |
| POST | `/api/transactions/adjustment` | Add or remove cash in a wallet | signed in, JWT sub | `CreateCashAdjustmentCommand` | body `CashAdjustmentRequest`: `WalletId`, `Direction`, `Amount`, `Note`, `TransactionDate?` | 201 `TransactionDto` |
| GET | `/api/transactions` | Paged, filtered list | signed in, JWT sub | `GetTransactionsQuery` | query `walletId?`, `partnerId?`, `search?`, `page` (default 1), `pageSize` (default 10) | 200 `PagedResult<TransactionDto>` |
| GET | `/api/transactions/{id}` | Read one transaction | signed in, JWT sub | `GetTransactionByIdQuery` | route `id` | 200 `TransactionDto` |
| PUT | `/api/transactions/{id}` | Edit a transaction | signed in, JWT sub | `UpdateTransactionCommand` | route `id`, body `UpdateTransactionRequest`: `PartnerId?`, `PayerMode`, `Total`, `DebtAmount?`, `Note?`, `TransactionDate?` | 200 `TransactionDto` |
| DELETE | `/api/transactions/{id}` | Delete a transaction | signed in, JWT sub | `DeleteTransactionCommand` | route `id` | 204 |
| GET | `/api/transactions/monthly-stats` | Income and spending per month | signed in, JWT sub | `GetMonthlyStatsQuery` | query `months` (default 6, clamped to 1..24 in the controller; months follow UTC+7 and wallet transfers are not counted) | 200 list of `MonthlyStatsDto` |
| GET | `/api/transactions/spending-stats` | Spending per day, month or quarter | signed in, JWT sub | `GetSpendingStatsQuery` | query `period` (`day`, `month` or `quarter`, default `day`; anything else counts as `day`), `limit` (default 30) | 200 list of `SpendingStatsDto` |
| GET | `/api/transactions/daily-spending-limit` | Today's spending against the limit | signed in, JWT sub | `GetDailySpendingLimitQuery` | none | 200 `DailySpendingLimitDto` |

## Transfers (3)

Money moved between two wallets of the same user. There is no update or delete.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/transfers` | Move money between wallets | signed in, JWT sub | `CreateTransferCommand` | body `CreateTransferRequest`: `FromWalletId`, `ToWalletId`, `Amount`, `Note?`, `SourceTransactionId?`, `DestinationTransactionId?` | 201 `TransferDto` |
| GET | `/api/transfers` | List transfers | signed in, JWT sub | `GetTransfersQuery` | none | 200 list of `TransferDto` |
| GET | `/api/transfers/{id}` | Read one transfer | signed in, JWT sub | `GetTransferByIdQuery` | route `id` | 200 `TransferDto` |

## Users (9)

Profile, password, defaults, spending limit and reminder settings of the signed-in user. There is no user id in any path.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/users/profile` | Read profile | signed in, JWT sub | `GetProfileQuery` | none | 200 `ProfileDto` |
| PUT | `/api/users/profile` | Change username and email | signed in, JWT sub | `UpdateProfileCommand` | body `UpdateProfileRequest`: `Username`, `Email?` | 204 |
| PUT | `/api/users/password` | Change password | signed in, JWT sub | `ChangePasswordCommand` | body `ChangePasswordRequest`: `CurrentPassword`, `NewPassword` | 204 |
| GET | `/api/users/preferences` | Read default wallet, default partner, limit | signed in, JWT sub | `GetUserPreferencesQuery` | none | 200 `UserPreferencesDto` |
| PUT | `/api/users/default-wallet` | Set or clear the default wallet | signed in, JWT sub | `UpdateDefaultWalletCommand` | body `UpdateDefaultWalletRequest`: `WalletId?` | 204 |
| PUT | `/api/users/default-partner` | Set or clear the default partner | signed in, JWT sub | `UpdateDefaultPartnerCommand` | body `UpdateDefaultPartnerRequest`: `PartnerId?` | 204 |
| PUT | `/api/users/daily-spending-limit` | Turn the daily limit on or off, set amount | signed in, JWT sub | `UpdateDailySpendingLimitCommand` | body `UpdateDailySpendingLimitRequest`: `Enabled`, `Amount?` | 204 |
| GET | `/api/users/reminder-settings` | Read reminder settings | signed in, JWT sub | `GetReminderSettingsQuery` | none | 200 `ReminderSettingsDto` |
| PUT | `/api/users/reminder-settings` | Change reminder settings | signed in, JWT sub | `UpdateReminderSettingsCommand` | body `UpdateReminderSettingsRequest`: `LogReminderEnabled`, `LogReminderTime`, `DebtReminderEnabled`, `DebtReminderDay`, `DebtReminderTime` | 204 |

## Wallets (5)

Wallets, with an optional parent wallet.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/wallets` | Create a wallet | signed in, JWT sub | `CreateWalletCommand` | body is the command: `Name`, `Description?`, `ParentWalletId?` | 201 `WalletDto` |
| GET | `/api/wallets` | List wallets | signed in, JWT sub | `GetWalletsQuery` | none | 200 list of `WalletDto` |
| GET | `/api/wallets/{id}` | Read one wallet | signed in, JWT sub | `GetWalletByIdQuery` | route `id` | 200 `WalletDto` |
| PUT | `/api/wallets/{id}` | Edit a wallet | signed in, JWT sub | `UpdateWalletCommand` | route `id`, body: `Name`, `Description?`, `ParentWalletId?` | 200 `WalletDto` |
| DELETE | `/api/wallets/{id}` | Delete a wallet | signed in, JWT sub | `DeleteWalletCommand` | route `id` | 204 |

Known gap: the `PUT /api/wallets/{id}` reply always has `Balance` 0 (`UpdateWalletCommandHandler`). Read the wallet again to get the real balance.

## Counts

| Controller | Actions |
| --- | --- |
| Auth | 6 |
| DebtPartners | 5 |
| Push | 4 |
| Transactions | 9 |
| Transfers | 3 |
| Users | 9 |
| Wallets | 5 |
| Total | 41 |

Counted on 2026-12-16.

## Error shape

All failures come from one exception handler and share one JSON shape: `type`, `title`, `status`, `errors`. Details, key names and status mapping: [03-api-and-errors.md](03-api-and-errors.md). Two exceptions in this catalog: `POST /api/auth/reset-password` returns its own `ResetPasswordResponse` body on 400, and `POST /api/auth/refresh` returns an empty 401 when no usable refresh token exists.

## How to recount

Run from the repo root. Each line is one count per controller, and the sum must equal the table above.

```bash
grep -cE "^\s*\[Http(Get|Post|Put|Delete|Patch)" backend/src/API/Controllers/*.cs
grep -hE "^\s*\[Http(Get|Post|Put|Delete|Patch)" backend/src/API/Controllers/*.cs | wc -l
```
