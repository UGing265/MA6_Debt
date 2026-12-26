# API Catalog

Every HTTP endpoint in `backend/src/API/Controllers/*.cs`. Total: 55 actions in 10 controllers. Routes are `api/[controller]` (case-insensitive), so `DebtPartnersController` is `/api/debtpartners`. Route, error and validation rules: [03-api-and-errors.md](03-api-and-errors.md). Balance meaning of `PayerMode`: [04-ledger-rules.md](04-ledger-rules.md).

Conventions for all tables:

- Auth values:
  - `anonymous`: only `AuthController`. No action uses `[AllowAnonymous]`, so every `/api/auth/*` action is anonymous.
  - `signed in`: class-level `[Authorize]`. Any signed-in account whose account is not locked. Used by `PresenceController`, `PushController` and `UsersController`.
  - `Member`: class-level `[Authorize(Policy = "Member")]`. Signed in and `is_admin` false in the database. Used by `DebtPartnersController`, `SpendingGroupsController`, `TransactionsController`, `TransfersController` and `WalletsController`. An admin account gets 403.
  - `Admin`: class-level `[Authorize(Policy = "Admin")]`. Signed in and `is_admin` true in the database. Used by `AdminController`. A normal user gets 403.
  - Both policies read `HttpContext.Items[ActiveUserKeys.IsAdmin]`, which `ActiveUserMiddleware` sets from the database on every request. Admin application handlers also call `AdminAccess.EnsureAdminAsync` and throw `ForbiddenException` on failure.
- "JWT sub" means the action reads the user id from the `sub` claim and puts it in `UserId` of the command or query. The client never sends it. A bad claim throws `UnauthorizedAccessException`.
- Every non-anonymous action can answer 401. A locked account gets 401 from `ActiveUserMiddleware` before the action runs, even with a valid access token. A signed-in caller who fails a Member or Admin policy gets 403.
- Admin responses never contain balances, amounts, notes, wallet names or partner names. They contain ids, names, email, status, page, device and times only.
- Names in the Application column are classes under `backend/src/Application/Features/`. Request classes named in the body column live in `backend/src/API/Contracts/` or next to the command.
- Success status is the one declared by `[ProducesResponseType]` and returned by the action.

## Auth (6)

Sign-in, session cookies, registration and password reset. Login and refresh set the access and refresh token cookies, logout and a failed refresh clear them.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | Sign in, set auth cookies, log the login | anonymous | `LoginCommand` | body `LoginRequest`: `Username`, `Password` | 200 `LoginResponse` |
| POST | `/api/auth/refresh` | Rotate tokens from a refresh token, refused for a locked account | anonymous | `RefreshCommand` | body `RefreshCommand` (optional): `RefreshToken`. If empty, the refresh cookie is used. Neither present or not authorized: 401 | 200 `RefreshResponse` |
| POST | `/api/auth/logout` | Revoke the refresh token, clear cookies, log the logout | anonymous | `LogoutCommand` | no body. Token is read from the refresh cookie | 204 |
| POST | `/api/auth/register` | Create an account | anonymous | `RegisterCommand` | body `RegisterRequest`: `Username`, `Password`, `Name`, optional `Email` | 200 `RegisterResponse` |
| POST | `/api/auth/forgot-password` | Start a password reset | anonymous | `ForgotPasswordCommand` | body `ForgotPasswordRequest`: `EmailOrUsername` | 200 `ForgotPasswordResponse` |
| POST | `/api/auth/reset-password` | Set a new password with a reset token | anonymous | `ResetPasswordCommand` | body `ResetPasswordRequest`: `Token`, `NewPassword`. `Success = false` answers 400 with `ResetPasswordResponse` | 200 `ResetPasswordResponse` |

- `LoginResponse` and `RefreshResponse` include `IsAdmin`. `GET /api/users/profile` returns `IsAdmin` too.
- A locked account with the correct password gets 401 with `errors.Unauthorized` = `This account has been locked.` A wrong password still gets the invalid-credentials error, so a wrong password never reveals the lock.
- Login writes a `login` activity row. Logout writes a `logout` row when a stored token is found. Login, logout, lock, unlock and presence read the device kind (`mobile`, `tablet`, `desktop`) from the `User-Agent` header, never from the body.

## Admin (4)

Admin policy. Read-only user list and activity feed, plus lock and unlock. Never returns money fields.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/admin/users` | List accounts with counts | Admin, JWT sub | `GetAdminUsersQuery` | query `search?`, `status?` (`online`, `today`, `idle`, `signedOut`, `locked`; empty means all) | 200 `AdminUsersDto` |
| GET | `/api/admin/activity` | Activity feed, newest first | Admin, JWT sub | `GetAdminActivityQuery` | query `search?`, `type?` (`login`, `logout`, `write`, `view`, `locked`, `unlocked`), `userId?`, `before?` (cursor, older rows only), `take` (default 50, clamped 1 to 100) | 200 `AdminActivityDto` |
| POST | `/api/admin/users/{id}/lock` | Lock an account | Admin, JWT sub | `LockUserCommand` | route `id` | 204 |
| POST | `/api/admin/users/{id}/unlock` | Unlock an account | Admin, JWT sub | `UnlockUserCommand` | route `id` | 204 |

- `AdminUsersDto`: `{ counts: { all, online, today, idle, signedOut, locked }, users: [{ id, name, email, status, page, device, lastSeenAt, createdAt }] }`. Admin accounts are left out of the list and the counts. `counts` covers all non-admin accounts; `users` applies `status` and `search`. Search matches name, email or username, ignoring case and Vietnamese accents.
- Status order: `locked` when `LockedAt` is set; else `signedOut` when the user has no refresh token with `RevokedAt == null` and `ExpiresAt > now`; else `online` when seen in the last 2 minutes; else `today` when seen today in UTC+7; else `idle`. The list is ordered by last seen descending, then name.
- `AdminActivityDto`: `{ items: [{ id, userId, userName, type, page, device, createdAt }], hasMore }`. Rows are kept 30 days. `page` is set on `view` rows only. `type` is lowercase. An unknown `type` answers 400 with `BusinessRule`. Search matches the user's name, email or username, ignoring case and Vietnamese accents.
- Lock sets `LockedAt`, revokes every refresh token of the target, logs a `locked` row and blocks login, refresh and live access tokens. An admin account cannot be locked (400). A missing user is 404. Locking an already locked user and unlocking an already open user are no-ops without a new log row. Unlock clears `LockedAt` and logs `unlocked`.
- Activity rows are written by `ActiveUserMiddleware` for successful POST, PUT, PATCH and DELETE calls outside `/api/auth`, `/api/presence` and `/api/admin`, plus explicit login, logout, view, locked and unlocked rows.

## DebtPartners (5)

People the user owes or is owed by. Delete is a soft delete (see [07-data-model.md](07-data-model.md)).

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/debtpartners` | Create a partner | Member, JWT sub | `CreateDebtPartnerCommand` | body is the command: `Name`, `Balance` (signed starting balance) | 201 `DebtPartnerDto` |
| GET | `/api/debtpartners` | List the user's partners | Member, JWT sub | `GetDebtPartnersQuery` | none | 200 list of `DebtPartnerDto` |
| GET | `/api/debtpartners/{id}` | Read one partner | Member, JWT sub | `GetDebtPartnerByIdQuery` | route `id` (guid) | 200 `DebtPartnerDto` |
| PUT | `/api/debtpartners/{id}` | Rename, or overwrite the current balance | Member, JWT sub | `UpdateDebtPartnerCommand` | route `id`, body: `Name`, `Balance` | 200 `DebtPartnerDto` |
| DELETE | `/api/debtpartners/{id}` | Remove a partner | Member, JWT sub | `DeleteDebtPartnerCommand` | route `id` | 204 |

## Presence (1)

Heartbeat with the page the user is on.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/presence` | Update last seen and report the current page | signed in, JWT sub | `UpdatePresenceCommand` | body `PresenceRequest`: `Page` in `home, quick, history, wallets, partners, transfers, profile, help, other` | 204 |

`UpdatePresenceCommand` returns `IRequest<Unit>`, so `UpdatePresenceValidator` runs and rejects an unknown page with 400. The handler writes `last_seen_at`, `last_seen_page` and `last_seen_device`, and writes a `view` activity row only when the page differs from `last_seen_page`. The device comes from the `User-Agent` header. The middleware treats `/api/presence` as silent, so no `write` row is added.

## Push (4)

Web push subscription for the reminders described in [05-push-and-reminders.md](05-push-and-reminders.md).

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/push/public-key` | VAPID public key for the browser | signed in | `GetPushPublicKeyQuery` | none | 200 `PushPublicKeyResponse`: `PublicKey` |
| POST | `/api/push/subscribe` | Save or update this browser's subscription | signed in, JWT sub | `SubscribePushCommand` | body `PushSubscriptionRequest`: `Endpoint`, `Keys.P256dh`, `Keys.Auth`, optional `Language` | 204 |
| DELETE | `/api/push/subscribe` | Remove a subscription | signed in, JWT sub | `UnsubscribePushCommand` | body `PushUnsubscribeRequest`: `Endpoint` | 204 |
| POST | `/api/push/test` | Send a test notification to the user | signed in, JWT sub | `SendTestPushCommand` | none | 204 |

`SubscribePushCommand` and `UnsubscribePushCommand` implement plain `IRequest`, so `ValidationBehavior` does not run their validators. `SubscribePushValidator` and `UnsubscribePushValidator` are never called. See [03-api-and-errors.md](03-api-and-errors.md).

## SpendingGroups (5)

Two levels of spending categories: a big group and a group. Archive replaces delete. The web app owns the color palette and icon glyphs.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/spendinggroups` | Read big groups, their groups, suggestions and the last group | Member, JWT sub | `GetSpendingGroupsQuery` | none | 200 `SpendingGroupsDto` |
| POST | `/api/spendinggroups/big` | Create a big group | Member, JWT sub | `CreateBigGroupCommand` | body is the command: `Name`, `Color`, `CountsTowardDailyLimit` | 201 `BigGroupDto` |
| PUT | `/api/spendinggroups/big/{id}` | Edit or archive a big group | Member, JWT sub | `UpdateBigGroupCommand` | route `id`, body: `Name`, `Color`, `CountsTowardDailyLimit`, `IsArchived` | 200 `BigGroupDto` |
| POST | `/api/spendinggroups` | Create a group | Member, JWT sub | `CreateSpendingGroupCommand` | body is the command: `Name`, `Icon`, `BigGroupId` | 201 `GroupDto` |
| PUT | `/api/spendinggroups/{id}` | Edit, move or archive a group | Member, JWT sub | `UpdateSpendingGroupCommand` | route `id`, body: `Name`, `Icon`, `BigGroupId`, `IsArchived` | 200 `GroupDto` |

- `SpendingGroupsDto`: `{ bigGroups: [{ id, name, color, countsTowardDailyLimit, isArchived, groups: [{ id, name, icon, isArchived }] }], suggestedGroupIds, lastGroupId }`. Big groups and groups are ordered by `SortOrder`, then `CreatedAt`.
- The first `GET /api/spendinggroups` for a user with no big group rows creates four default big groups: `Sinh hoạt` (color 0, counts toward the daily limit) with `Ăn uống`, `Đi chợ`, `Xăng xe`; `Nhà ở` (color 1) with `Tiền thuê`, `Điện`, `Nước`, `Internet`; `Phát sinh` (color 2) with `Sửa chữa`, `Quà tặng`, `Khám bệnh`; `Subscription` (color 3) with `ChatGPT`, `Claude`, `Xem phim`. `SpendingGroupRules.EnsureDefaultsAsync` runs only when the user has no big group rows and is idempotent.
- `suggestedGroupIds` holds up to 4 active groups: most used in the last 60 days, then the remaining active groups in default order. `lastGroupId` is null unless the last used group is still active.
- `Color` is 0 to 5. `Name` is trimmed, not empty, at most 40 characters, and unique per user ignoring case. `Icon` matches `^[a-z]{2,20}$`. Archived groups and groups in an archived big group are rejected when assigned to a transaction or used for a new group. Moving a group into an archived big group is rejected; staying in its current archived big group is allowed.
- There is no delete endpoint. Archiving sets `IsArchived`. The handlers allow archiving every big group, including the last active one. `SpendingGroupTests.Last_big_group_can_be_archived_and_a_created_one_counts_toward_the_limit_by_default` covers this.
- Create responses return a `BigGroupDto` without child groups (and a `GroupDto` for a group); update responses for a big group include `groups`.

## Transactions (12)

Money movements on wallets, with optional debt against a partner and an optional spending group, plus stats.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/transactions/quick-deduct` | Record a spend, optionally with debt and group | Member, JWT sub | `QuickDeductCommand` | body `QuickDeductRequest`: `WalletId?`, `PartnerId?`, `PayerMode`, `Total`, `DebtAmount?`, `IsRepayment`, `Note?`, `TransactionDate?`, `SpendingGroupId?` | 201 `QuickDeductResponse` |
| POST | `/api/transactions/adjustment` | Add or remove cash in a wallet | Member, JWT sub | `CreateCashAdjustmentCommand` | body `CashAdjustmentRequest`: `WalletId`, `Direction`, `Amount`, `Note`, `TransactionDate?`, `SpendingGroupId?` | 201 `TransactionDto` |
| GET | `/api/transactions` | Paged, filtered list | Member, JWT sub | `GetTransactionsQuery` | query `walletId?`, `partnerId?`, `search?`, `page` (default 1), `pageSize` (default 10, max 100) | 200 `PagedResult<TransactionDto>` |
| GET | `/api/transactions/{id}` | Read one transaction | Member, JWT sub | `GetTransactionByIdQuery` | route `id` | 200 `TransactionDto` |
| PUT | `/api/transactions/{id}` | Edit a transaction | Member, JWT sub | `UpdateTransactionCommand` | route `id`, body `UpdateTransactionRequest`: `PartnerId?`, `PayerMode`, `Total`, `DebtAmount?`, `Note?`, `TransactionDate?` | 200 `TransactionDto` |
| PUT | `/api/transactions/{id}/spending-group` | Set or clear the spending group | Member, JWT sub | `ChangeSpendingGroupCommand` | route `id`, body `ChangeSpendingGroupRequest`: `SpendingGroupId?` | 200 `TransactionDto` |
| PUT | `/api/transactions/{id}/balance-adjustment` | Mark or unmark a wallet balance adjustment | Member, JWT sub | `SetBalanceAdjustmentCommand` | route `id`, body `SetBalanceAdjustmentRequest`: `IsBalanceAdjustment` | 200 `TransactionDto` |
| DELETE | `/api/transactions/{id}` | Delete a transaction | Member, JWT sub | `DeleteTransactionCommand` | route `id` | 204 |
| GET | `/api/transactions/monthly-stats` | Income and spending per month | Member, JWT sub | `GetMonthlyStatsQuery` | query `months` (default 6, clamped to 1 to 24 in the controller; months follow UTC+7) | 200 list of `MonthlyStatsDto` |
| GET | `/api/transactions/spending-stats` | Spending per day, month or quarter | Member, JWT sub | `GetSpendingStatsQuery` | query `period` (`day`, `month` or `quarter`, default `day`), `limit` (default 30, clamped in the controller to 1 to 90 for `day`, 1 to 24 for `month`, 1 to 12 for `quarter`) | 200 list of `SpendingStatsDto` |
| GET | `/api/transactions/spending-stats/by-group` | Spending of one month by big group and group | Member, JWT sub | `GetSpendingByGroupQuery` | query `month?` as `YYYY-MM` in UTC+7; empty means the current month | 200 `SpendingByGroupDto` |
| GET | `/api/transactions/daily-spending-limit` | Today's spending against the limit | Member, JWT sub | `GetDailySpendingLimitQuery` | none | 200 `DailySpendingLimitDto` |

- `TransactionDto` includes `spendingGroupId`, `spendingGroupName`, `spendingGroupIcon`, `spendingGroupColor` and `isBalanceAdjustment`. `spendingGroupColor` is the color index of the big group. `TransactionGroupInfo.FillAsync` fills the name, icon and color on every reply that carries `spendingGroupId`.
- `QuickDeduct` stores `SpendingGroupId` only when the wallet delta is negative. `CashAdjustment` stores it only for a debit. On any other row the id is ignored. When stored, the group must belong to the user, be active and have an active big group (404 or 400 otherwise). `QuickDeductRequest.IsRepayment` is ignored for `ToiTra`.
- `ChangeSpendingGroup` accepts a non-null group only on rows with `Amount < 0` and no transfer leg (`SpendingRules.CanHaveGroup`). Clearing with `SpendingGroupId: null` always clears the field. It does not check the month lock. `SetBalanceAdjustment` rejects `true` for a row with a partner or a transfer leg and does not check the month lock.
- `UpdateTransaction` and `DeleteTransaction` still reject a past month (UTC+7) with 400. Their validators still apply.
- `MonthlyStatsDto`: `month`, `monthLabel`, `expense`, `income`, `debtIncrease`, `debtDecrease`. Both wallet transfer legs and balance adjustments are left out of expense and income. `SpendingRules` classifies the rest.
- `SpendingByGroupDto`: `{ total, adjustmentTotal, ungroupedTotal, bigGroups: [{ id, name, color, total, groups: [{ id, name, icon, total }] }] }`. `total` is spending in the UTC+7 month. `adjustmentTotal` is spending flagged as a balance adjustment, outside `total`. `ungroupedTotal` is `total` minus the sum of big group totals, so it includes spending whose group was removed. Archived big groups and groups appear only when their total is above 0.
- `GetSpendingByGroup` rejects a bad `month` value with 400 (`Month must look like 2026-12.`).
- `DailySpendingLimitDto`: `date`, `enabled`, `limitAmount`, `spentAmount`, `remainingAmount`, `overAmount`. Daily limit and spending rules: [04-ledger-rules.md](04-ledger-rules.md).

## Transfers (3)

Money moved between two wallets of the same user. There is no update or delete.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/transfers` | Move money between wallets | Member, JWT sub | `CreateTransferCommand` | body `CreateTransferRequest`: `FromWalletId`, `ToWalletId`, `Amount`, `Note?`, `SourceTransactionId?`, `DestinationTransactionId?` | 201 `TransferDto` |
| GET | `/api/transfers` | List transfers | Member, JWT sub | `GetTransfersQuery` | none | 200 list of `TransferDto` |
| GET | `/api/transfers/{id}` | Read one transfer | Member, JWT sub | `GetTransferByIdQuery` | route `id` | 200 `TransferDto` |

## Users (9)

Profile, password, defaults, spending limit and reminder settings of the signed-in user. There is no user id in any path.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/users/profile` | Read profile | signed in, JWT sub | `GetProfileQuery` | none | 200 `ProfileDto` (includes `IsAdmin`) |
| PUT | `/api/users/profile` | Change username and email | signed in, JWT sub | `UpdateProfileCommand` | body `UpdateProfileRequest`: `Username`, `Email?` | 204 |
| PUT | `/api/users/password` | Change password | signed in, JWT sub | `ChangePasswordCommand` | body `ChangePasswordRequest`: `CurrentPassword`, `NewPassword` | 204 |
| GET | `/api/users/preferences` | Read default wallet, default partner, limit | signed in, JWT sub | `GetUserPreferencesQuery` | none | 200 `UserPreferencesDto` |
| PUT | `/api/users/default-wallet` | Set or clear the default wallet | signed in, JWT sub | `UpdateDefaultWalletCommand` | body `UpdateDefaultWalletRequest`: `WalletId?` | 204 |
| PUT | `/api/users/default-partner` | Set or clear the default partner | signed in, JWT sub | `UpdateDefaultPartnerCommand` | body `UpdateDefaultPartnerRequest`: `PartnerId?` | 204 |
| PUT | `/api/users/daily-spending-limit` | Turn the daily limit on or off, set amount | signed in, JWT sub | `UpdateDailySpendingLimitCommand` | body `UpdateDailySpendingLimitRequest`: `Enabled`, `Amount?` | 204 |
| GET | `/api/users/reminder-settings` | Read reminder settings | signed in, JWT sub | `GetReminderSettingsQuery` | none | 200 `ReminderSettingsDto` |
| PUT | `/api/users/reminder-settings` | Change reminder settings | signed in, JWT sub | `UpdateReminderSettingsCommand` | body `UpdateReminderSettingsRequest`: `LogReminderEnabled`, `LogReminderTime`, `DebtReminderEnabled`, `DebtReminderDay`, `DebtReminderTime` | 204 |

`UpdateProfileCommand`, `ChangePasswordCommand` and `UpdateReminderSettingsCommand` implement plain `IRequest`, so `ValidationBehavior` does not run their validators. `UpdateProfileValidator`, `ChangePasswordValidator` and `UpdateReminderSettingsValidator` are never called. See [03-api-and-errors.md](03-api-and-errors.md).

## Wallets (6)

Wallets, with an optional parent wallet, plus balance adjustment.

| Method | Path | Purpose | Auth | Application class | Body or query | Success |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/wallets` | Create a wallet | Member, JWT sub | `CreateWalletCommand` | body is the command: `Name`, `Description?`, `ParentWalletId?` | 201 `WalletDto` |
| GET | `/api/wallets` | List wallets | Member, JWT sub | `GetWalletsQuery` | none | 200 list of `WalletDto` |
| GET | `/api/wallets/{id}` | Read one wallet | Member, JWT sub | `GetWalletByIdQuery` | route `id` | 200 `WalletDto` |
| POST | `/api/wallets/{id}/adjust-balance` | Set a wallet to the user's real balance | Member, JWT sub | `AdjustBalanceCommand` | route `id`, body: `ActualBalance`. The controller sets `Id` and `UserId` | 200 `AdjustBalanceResponse` |
| PUT | `/api/wallets/{id}` | Edit a wallet | Member, JWT sub | `UpdateWalletCommand` | route `id`, body: `Name`, `Description?`, `ParentWalletId?` | 200 `WalletDto` |
| DELETE | `/api/wallets/{id}` | Delete a wallet | Member, JWT sub | `DeleteWalletCommand` | route `id` | 204 |

- `AdjustBalanceResponse`: `{ previousBalance, newBalance, difference }`. The server sums the wallet rows, computes `difference = ActualBalance - previousBalance` and adds one flagged transaction when the difference is not 0. A difference of 0 adds no row. See [04-ledger-rules.md](04-ledger-rules.md).
- Known gap: the `PUT /api/wallets/{id}` reply always has `Balance` 0 (`UpdateWalletCommandHandler`). Read the wallet again to get the real balance.

## Counts

| Controller | Actions |
| --- | --- |
| Admin | 4 |
| Auth | 6 |
| DebtPartners | 5 |
| Presence | 1 |
| Push | 4 |
| SpendingGroups | 5 |
| Transactions | 12 |
| Transfers | 3 |
| Users | 9 |
| Wallets | 6 |
| Total | 55 |

Counted on 2026-12-26.

## Error shape

All failures come from one exception handler and share one JSON shape: `type`, `title`, `status`, `errors`. Details, key names and status mapping: [03-api-and-errors.md](03-api-and-errors.md). `ForbiddenException` answers 403 with the key `Forbidden`. A Member or Admin policy failure answers 403 before the action runs. Two exceptions in this catalog: `POST /api/auth/reset-password` returns its own `ResetPasswordResponse` body on 400, and `POST /api/auth/refresh` returns an empty 401 when no usable refresh token exists or the user is locked.

## How to recount

Run from the repo root. Each line is one count per controller, and the sum must equal the table above.

```bash
grep -cE "^\s*\[Http(Get|Post|Put|Delete|Patch)" backend/src/API/Controllers/*.cs
grep -hE "^\s*\[Http(Get|Post|Put|Delete|Patch)" backend/src/API/Controllers/*.cs | wc -l
```
