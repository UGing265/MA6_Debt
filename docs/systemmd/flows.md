# End-to-End Flows

How each user action travels from the web page to the database. Every flow lists the real files in order. Balance math lives only in [04-ledger-rules](backend/04-ledger-rules.md); ledger flows below say what the handler does and link there.

Common path for every call after login: page or hook, an `api/` module, `apiFetch` in `frontend/src/lib/apiClient.ts`, CORS and the origin check, JWT bearer, `ActiveUserMiddleware` (401 when the user is locked or missing, sets `is_admin`, writes last seen at most once a minute, logs a `write` activity row after a successful write), `[Authorize]` or a `Member`/`Admin` policy (403 on failure), an API controller (`[Route("api/[controller]")]`), `ValidationBehavior` only for `IRequest<TResponse>` commands, the MediatR handler, `ApplicationDbContext`. Errors are mapped by `GlobalExceptionHandler` (see [03-api-and-errors](backend/03-api-and-errors.md)). Data fetching rules: [frontend 04](frontend/04-data-fetching-and-state.md).

## Index

1. [Login and token refresh](#1-login-and-token-refresh)
2. [Forgot password and reset password](#2-forgot-password-and-reset-password)
3. [Quick entry (payer mode 0 and 1)](#3-quick-entry-payer-mode-0-and-1)
4. [Update and delete a transaction](#4-update-and-delete-a-transaction)
5. [Partner repayment](#5-partner-repayment)
6. [Wallet transfer](#6-wallet-transfer)
7. [Cash adjustment](#7-cash-adjustment)
8. [Monthly stats, spending stats and daily spending limit](#8-monthly-stats-spending-stats-and-daily-spending-limit)
9. [Push subscribe and test push](#9-push-subscribe-and-test-push)
10. [Log reminder and debt reminder](#10-log-reminder-and-debt-reminder)
11. [Mobile quick entry](#11-mobile-quick-entry)
12. [Log spending with a group](#12-log-spending-with-a-group)
13. [Adjust a wallet](#13-adjust-a-wallet)
14. [Presence heartbeat and admin polling](#14-presence-heartbeat-and-admin-polling)
15. [Lock an account](#15-lock-an-account)

## 1. Login and token refresh

Purpose: sign in, keep the session alive, sign out. Tokens live in cookies and in localStorage.

1. `frontend/src/features/auth/components/LoginForm.tsx` (desktop) and `frontend/src/app/(auth)/login/_mobile/MobileLoginScreen.tsx` validate with `createLoginSchema` and call `login` in `frontend/src/features/auth/api/auth.ts`. This module uses plain `fetch` with `credentials: "include"`, not `apiFetch`.
2. `POST /api/auth/login` reaches `AuthController.Login` (`backend/src/API/Controllers/AuthController.cs`, anonymous) and sends `LoginCommand` with `Username`, `Password` and `Device` from the `User-Agent` header; `LoginValidator` runs first.
3. `LoginCommandHandler` loads the user by username and checks `IPasswordHasher.VerifyPassword`. A wrong name or password throws `UnauthorizedAccessException` (401). After the password matches, a non-null `LockedAt` throws `UnauthorizedAccessException` with `UserSessionGuard.LockedMessage`. The error shape carries `errors.Unauthorized` with `This account has been locked.` A wrong password still gets the invalid-credentials error, so it never reveals the lock. Both login screens detect the locked error with `isLockedAccountError` and show `t.admin.loginLocked`; every other error keeps `parseErrorResponse`.
4. It creates an access token (`ITokenGenerator.GenerateAccessToken`) and a random refresh token. Only the hash is stored, as a new `RefreshToken` row with a new `FamilyId` and an expiry (default 7 days, `Jwt:RefreshTokenExpirationDays`). It also adds a `login` activity row with the device kind.
5. The controller sets two cookies from `AuthCookieOptions` (`access_token`, `refresh_token` by default; HttpOnly, Secure, SameSite None, path `/`) and returns `LoginResponse` with both tokens and `IsAdmin`.
6. `setStoredTokens` in `frontend/src/lib/apiClient.ts` writes both tokens to localStorage (keys `access_token`, `refresh_token`) as a fallback. `LoginForm` and `MobileLoginScreen` go to `/admin` when `result.isAdmin` is true, otherwise to `/dashboard`.
7. Later requests: `apiFetch` adds `Authorization: Bearer` from localStorage. The JWT handler in `backend/src/API/Program.cs` (`OnMessageReceived`) reads the cookie only when no Bearer header is present. `ActiveUserMiddleware` then refuses a locked account with 401 and sets `is_admin`.
8. On a 401 (except for the four `/api/auth/*` endpoints or `skipAuthRefresh`), `apiFetch` calls `refreshSessionOnce`: one shared promise, `POST /api/auth/refresh` with the stored refresh token in the body (the cookie is used when the body has none). On success it stores the new tokens and retries the original request once. On failure it clears tokens, `redirectToLogin` sends the user to `/login` and the call throws.
9. `RefreshCommandHandler` first returns unauthorized when the stored token's user has `LockedAt != null`. Otherwise it rotates inside a DB transaction: unknown or expired hash gives unauthorized; a revoked hash being reused revokes the whole family; otherwise it marks the old row revoked (`ReplacedByTokenHash`) and inserts a new row in the same family. `RefreshResponse` includes `IsAdmin`. The controller clears both cookies and returns 401 when unauthorized.
10. Keep alive: `frontend/src/app/(dashboard)/layout.tsx` calls `getProfile` every 60 seconds (`SESSION_REFRESH_INTERVAL_MS`), which triggers step 8 when the access token expired. If that fails it calls `logout()` and goes to `/login`. A profile with `isAdmin` true is sent to `/admin`. The layout also calls `usePresence` (flow 14). `RootAuthGate.tsx` on `/` calls `refreshSession` and goes to `/admin` when the session has `isAdmin`, otherwise `/dashboard`, when it works.
11. Logout: `logout()` clears localStorage, then `POST /api/auth/logout` with cookies. The controller sends `LogoutCommand` with the device from `User-Agent`. `LogoutCommandHandler` revokes the refresh token found in the cookie (it does not read localStorage) and adds a `logout` activity row when that token exists. The controller clears both cookies and returns 204.

Route protection is client side only: no Next middleware file exists in `frontend/`.

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as apiClient apiFetch
    participant A as AuthController
    participant H as Refresh handler
    participant D as DB RefreshTokens
    B->>A: POST /api/auth/login
    A->>D: insert RefreshToken (hash, FamilyId)
    A-->>B: cookies + token + refreshToken
    B->>C: any API call
    C->>A: request (Bearer)
    A-->>C: 401 expired
    C->>H: POST /api/auth/refresh
    H->>D: revoke old row, insert new row
    H-->>C: new tokens
    C->>A: retry original request
```

## 2. Forgot password and reset password

Purpose: let a user set a new password through an emailed link.

1. `frontend/src/app/(auth)/forgot-password/page.tsx` calls `forgotPassword` (`frontend/src/features/auth/api/auth.ts`, plain `fetch`): `POST /api/auth/forgot-password` with `emailOrUsername`.
2. `AuthController.ForgotPassword` sends `ForgotPasswordCommand`. The handler is in the same file, `backend/src/Application/Features/Auth/ForgotPassword/ForgotPasswordCommand.cs`.
3. It trims and lowercases the input and finds a user by username or email. No user, or a user without an email, returns the same generic message. The page shows its submitted notice either way.
4. It inserts a `PasswordResetToken` (`backend/src/Domain/Entities/PasswordResetToken.cs`): a 64 character random hex string stored as plain text in `Token`, `ExpiresAt` = now + 15 minutes, `IsUsed` false.
5. The link is the first `Cors:Origins` entry (fallback `http://localhost:3000`) plus `/reset-password?token=...`. `IEmailService.SendPasswordResetEmailAsync` is implemented by `GmailEmailService` (SMTP settings under `Smtp:`).
6. `frontend/src/app/(auth)/reset-password/page.tsx` reads `token` from the query string, checks length of at least 6 and matching confirmation, then calls `resetPassword`: `POST /api/auth/reset-password` with `token` and `newPassword`.
7. `ResetPasswordCommandHandler` (file `ResetPasswordCommand.cs`) rejects blank input, then looks up the token. Not found, `IsUsed`, or `ExpiresAt` in the past gives `Success = false`, which the controller turns into 400.
8. It checks the new password has at least 6 characters, hashes it (`IPasswordHasher.HashPassword`), sets `IsUsed = true` and saves once. A too-short password does not consume the token.
9. The page shows success and goes to `/login` after 2.5 seconds.

Known gaps: with no SMTP sender or app password configured, `GmailEmailService` writes the full reset link to the warning log and sends nothing. A reset or a password change revokes every refresh token of that user (`RefreshTokenRevocation`), but an access token already issued works until it expires (15 minutes by default). Older unused reset tokens of the same user stay valid until they expire.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as AuthController
    participant D as DB
    participant M as GmailEmailService
    B->>A: POST forgot-password
    A->>D: insert PasswordResetToken (15 min)
    A->>M: send link
    A-->>B: generic message
    B->>A: POST reset-password (token, newPassword)
    A->>D: set PasswordHash, IsUsed = true
    A-->>B: success or 400
```

## 3. Quick entry (payer mode 0 and 1)

Purpose: record one spending row and, when a partner is involved, move their balance. Modes: [04-ledger-rules](backend/04-ledger-rules.md).

1. `frontend/src/app/(dashboard)/quick-deduct/page.tsx` has two tabs. The default tab renders `frontend/src/features/transaction/components/QuickDebtForm.tsx`.
2. The form loads `useWallets` and `useDebtPartners`. Only child wallets (with a `parentWalletId`) are selectable. Defaults come from localStorage keys `defaultWalletId` and `defaultPartnerId`.
3. The form schema requires a wallet, `total` above 0, a payer mode, a partner (always, from this form), `debtAmount` of at least 0 and a note of at most 300 characters. `PayerModeToggle` picks 0 (`PayerMode.ToiTra`) or 1 (`PayerMode.PartnerTra`).
4. `onSubmit` builds the body with `mapQuickDebtToPayload` (`features/transaction/model/quickDeduct.ts`): `walletId`, `total`, `payerMode`, `partnerId`, `debtAmount` only when above 0, and a trimmed `note`. It sends no `transactionDate`, so the server uses the current UTC time. `QuickDebtForm` shows `SpendingGroupField` when `PayerMode` is `ToiTra` and adds `spendingGroupId` only for that mode (flow 12).
5. `useQuickDeductSubmit` (`features/transaction/hooks/useTransactionSubmit.ts`) calls `quickDeductTransaction` (`features/transaction/api/transactions.ts`): `POST /api/transactions/quick-deduct`. On success it calls `triggerWalletsRefresh`, `triggerDebtPartnersRefresh` and `triggerHistoryRefresh`.
6. `TransactionsController.QuickDeduct` takes the user id from the JWT `sub` claim and sends `QuickDeductCommand`.
7. `QuickDeductValidator` checks: `Total` above 0; the wallet is the user's (or a default wallet exists); the partner is the user's and not deleted; `DebtAmount` is not negative and not above `Total`; the payer mode is in the enum. Failures return 400. The validator does not check `SpendingGroupId`.
8. `QuickDeductCommandHandler` resolves the default wallet and partner when missing, loads both scoped to the user (otherwise `NotFoundException`, 404), and asks `TransactionLedger` for the wallet and partner deltas. When `SpendingGroupId` is present and the wallet delta is negative, it calls `SpendingGroupRules.RequireAssignableAsync` (own, active group with an active big group; 404 or 400 otherwise) and stores the id; on a non-spending result the id is ignored. It adds one `Transaction` row (with `PayerMode`, `TotalAmount`, `DebtAmount`, `PartnerBalanceBefore`, `PartnerBalanceAfter`, `SpendingGroupId`), updates `DebtPartner.Balance` when the partner delta is not 0, and saves once.
9. The reply is 201 with the transaction (`TransactionGroupInfo.FillAsync` fills group name, icon and big group color) and a `notification` text (partner owes you, you owe the partner, or settled). The form shows it under the button and resets.

Effect by mode, link only: mode 0 changes the wallet (through the new row) and the partner balance; mode 1 changes only the partner balance, and also adds the total to the wallet when the request sets `isRepayment`. Numbers: [04-ledger-rules](backend/04-ledger-rules.md).

```mermaid
sequenceDiagram
    participant F as QuickDebtForm
    participant C as apiFetch
    participant T as TransactionsController
    participant H as QuickDeductCommandHandler
    participant D as DB
    F->>C: quickDeductTransaction(payload)
    C->>T: POST /api/transactions/quick-deduct
    T->>H: QuickDeductCommand (validator first)
    H->>D: load wallet, partner (user scope)
    H->>D: add Transaction, update DebtPartner.Balance, SaveChanges
    T-->>F: 201 transaction + notification
    F->>F: triggerWalletsRefresh, triggerDebtPartnersRefresh, triggerHistoryRefresh
```

## 4. Update and delete a transaction

Purpose: fix or remove a row while undoing and reapplying its partner effect. Rules: [04-ledger-rules](backend/04-ledger-rules.md).

1. `frontend/src/app/(dashboard)/history/[id]/page.tsx` renders `TransactionDetailPage.tsx` (`frontend/src/features/history/components/`). It loads `GET /api/transactions/{id}` (`getHistoryItem`). The reply has `isLocked` from `MonthLockPolicy`; the edit, debt and delete buttons in `AmountCard.tsx` are disabled when it is true. The page also renders `GroupCard` on desktop, and `MobileTransactionDetailScreen` renders `MobileGroupRows` on mobile; both group and adjustment controls stay usable when `isLocked` is true.
2. Edit note or date: `EditTransactionDialog` then `handleSaveEdit` calls `updateTransactionDebt` (`features/history/api/history.ts`) with the current partner, mode, total and debt amount plus the new note and date.
3. Change partner, mode or debt amount: `DebtDialog` then `handleSaveDebt` calls the same function. Leaving the partner empty sends `PartnerId: null`, which removes the partner from the row.
4. The call is `PUT /api/transactions/{id}` with `PartnerId`, `PayerMode`, `Total`, `DebtAmount`, `Note`, `TransactionDate` (`TransactionsController.Update`, `UpdateTransactionCommand`).
5. `UpdateTransactionValidator`: `Total` above 0, debt between 0 and `Total`, payer mode in the enum, note at most 255 characters.
6. `UpdateTransactionCommandHandler` loads the row scoped to the user (404 otherwise), then `MonthLockPolicy.IsLocked` throws `InvalidOperationException` (400) when the row is not in the current month (UTC+7).
7. Partner effect: removing a partner, adding one, or changing partner, mode, total or debt makes it undo the stored effect on the old partner (`TransactionLedger.OriginalPartnerDelta`, including soft-deleted partners) and apply the new delta to the new one, then rewrite `PartnerBalanceBefore` and `PartnerBalanceAfter`. A note or date change alone leaves balances alone.
8. The row's `Amount` is recomputed only when the payer mode or total changed, so editing a note, date or partner never moves the wallet. One `SaveChangesAsync`, reply is the updated DTO.
9. Delete: `DeleteTransactionDialog` then `handleDelete` calls `deleteHistoryItem`: `DELETE /api/transactions/{id}`, then the page goes to `/history`.
10. `DeleteTransactionCommandHandler` loads the row scoped to the user, applies the same month lock, subtracts the stored partner delta from the partner, removes the row and saves once. A missing partner makes it throw (400). The wallet needs no fix because its balance is the sum of its rows.
11. Group and flag changes: `GroupCard` (desktop) and `MobileGroupRows` (mobile) use `useTransactionGroup`. `canChangeGroup` allows rows with `amount < 0`, no `transferId` and `isBalanceAdjustment` false; `changeTransactionGroup` sends `PUT /api/transactions/{id}/spending-group`. `canMarkAdjustment` allows rows with no `partnerId` and no `transferId`; `setTransactionAdjustment` sends `PUT /api/transactions/{id}/balance-adjustment`. Both handlers skip `MonthLockPolicy`, so they work on a locked row. They never move wallet or partner balances. The hook then reloads `getHistoryItem` and triggers history and wallet refresh.

Known gaps: `updateHistoryNote` in `history.ts` has no caller (it would send no partner). A lock error from the server makes the page refetch and show a generic failure toast. `UpdateTransactionValidator` does not require a partner for mode 1, unlike the quick entry validator.

```mermaid
sequenceDiagram
    participant P as TransactionDetailPage
    participant T as TransactionsController
    participant H as UpdateTransactionCommandHandler
    participant D as DB
    P->>T: PUT /api/transactions/{id}
    T->>H: UpdateTransactionCommand
    H->>D: load Transaction (user scope)
    H->>H: MonthLockPolicy.IsLocked
    H->>D: undo old partner delta, apply new, SaveChanges
    T-->>P: 200 TransactionDto
```

## 5. Partner repayment

Purpose: pay a debt off or receive a repayment. There is no separate repayment endpoint; the backend has no repayment handler.

1. `frontend/src/app/(dashboard)/partners/page.tsx` shows a repay button per partner (disabled when the balance is 0) that opens `PartnerRepaymentDialog` (`frontend/src/features/debt/components/PartnerRepaymentDialog.tsx`).
2. The dialog picks a child wallet (the `defaultWalletId` from localStorage, else the first), an amount and a note. The default payer mode is 1 (`PartnerTra`) when the partner balance is above 0, otherwise 0 (`ToiTra`). The user can switch.
3. Client checks: wallet required, amount above 0, a balance to repay, amount not above the outstanding absolute balance, and the chosen mode must lower the outstanding amount (`payerModeDoesNotReduce` message).
4. It calls `useQuickDeductSubmit().mutateAsync` with `walletId`, `partnerId`, `payerMode`, `total: amount`, `debtAmount: amount`, `isRepayment: true` and `note: withRepayMarker(note)`. `withRepayMarker` (`features/history/utils/historyKind.ts`) prefixes `[repay]`, which history uses to show the row as a repayment.
5. The request is `POST /api/transactions/quick-deduct`, so steps 6 to 9 of flow 3 apply, and the request sends no spending group. It ends in payer mode 0 or 1 as chosen. Mode 1 with `isRepayment` lowers the partner balance and adds the amount to the wallet. Mode 0 lowers what the user owes and takes the amount out of the wallet. Numbers: [04-ledger-rules](backend/04-ledger-rules.md).
6. On success the hook refreshes wallets, partners and history, and the dialog closes. On error the message shows inside the dialog.

## 6. Wallet transfer

Purpose: move money between two of the user's wallets. No partner, no payer mode.

1. `frontend/src/app/(dashboard)/transfer/page.tsx` renders `frontend/src/features/transfers/components/TransferForm.tsx`.
2. The form loads wallets with `getTransferWallets` (`GET /api/wallets`). `TransferFormSchema` (`types/transferForm.ts`) requires two different wallets, an amount above 0 and an amount not above the source balance shown on screen.
3. `onSubmit` calls `createTransfer` (`features/transfers/api/transfers.ts`): `POST /api/transfers` with `fromWalletId`, `toWalletId`, `amount`, `note` (null when empty).
4. `TransfersController.Create` (`backend/src/API/Controllers/TransfersController.cs`) sends `CreateTransferCommand`.
5. `CreateTransferValidator`: both wallet ids set and different, amount above 0, both wallets belong to the user (404 otherwise), and the source wallet row sum must cover the amount (`Insufficient balance in source wallet`, 400). The same-parent check `EnsureWalletsShareSameParent` exists in the file but is not wired into any rule.
6. `CreateTransferCommandHandler` reads both wallet names and builds three objects: a `Transfer` row, a debit `Transaction` on the source wallet (`Amount` = minus the amount, note `Transfer to <wallet>`), and a credit `Transaction` on the destination (plus the amount, note `Transfer from <wallet>`). Both rows use the current UTC time, and the `Transfer` stores both transaction ids.
7. All three are saved in one `SaveChangesAsync`. The reply is 201 `TransferDto`.
8. The form resets and reloads its own wallet list (`loadWallets`). It does not call the global refresh triggers.

Stats skip both wallet transfer legs through `SpendingRules.IsTransferLeg` (flow 8).

## 7. Cash adjustment

Purpose: correct a wallet by adding or removing cash. Personal only, no partner.

1. The second tab of `/quick-deduct` renders `frontend/src/features/transaction/components/AdjustmentForm.tsx`.
2. `AdjustmentSchema` (`features/transaction/model/adjustment.ts`): wallet required, amount above 0, direction `Credit` (0) or `Debit` (1), note optional up to 300 characters. `mapAdjustmentToPayload` trims the note and drops an empty one. The form shows `SpendingGroupField` when the direction is `Debit`.
3. `useCashAdjustmentSubmit` calls `createCashAdjustment`: `POST /api/transactions/adjustment`. `AdjustmentForm` adds `spendingGroupId` only for a `Debit`; a `Credit` sends none (flow 12). On success it calls the three refresh triggers.
4. `TransactionsController.CashAdjustment` sends `CreateCashAdjustmentCommand` with the optional `SpendingGroupId`.
5. `CreateCashAdjustmentValidator`: amount above 0, note at most 255 characters, wallet belongs to the user. No rule requires a note, although comments say so. The validator does not check `SpendingGroupId`.
6. `CreateCashAdjustmentCommandHandler` verifies the wallet (404 otherwise) and signs the amount by direction. When `SpendingGroupId` is present and the signed amount is negative, it calls `SpendingGroupRules.RequireAssignableAsync` (own, active group with an active big group) and stores the id; a credit ignores the id. It adds one `Transaction` with `PartnerId`, `PayerMode`, `TotalAmount`, `DebtAmount` and the partner balance fields all null, the optional `SpendingGroupId`, and the date from the request or now (UTC). It saves, fills group name, icon and big group color through `TransactionGroupInfo.FillAsync`, and returns 201 with the DTO.

Known gap: the form allows 300 characters but the validator stops at 255, so a note of 256 to 300 characters fails with 400.

## 8. Monthly stats, spending stats and daily spending limit

Purpose: read-only numbers for the dashboard and the history group tab. All queries filter on `Wallet.UserId` equal to the JWT user, so a user never sees another user's data. What counts as spending or income: [04-ledger-rules](backend/04-ledger-rules.md); `SpendingRules` is shared by them.

1. `/dashboard` re-exports `frontend/src/app/(dashboard)/wallets/dashboard/page.tsx` (also reachable at `/wallets/dashboard`).
2. Daily limit: the page calls `getDailySpendingLimit` (`features/history/api/history.ts`): `GET /api/transactions/daily-spending-limit`, shown by `DailyLimitCard`. It refetches when `subscribeToHistoryRefresh` fires.
3. Spending chart: `SpendingChart.tsx` calls `getSpendingStats(period, limit)`: `GET /api/transactions/spending-stats?period=&limit=`. Defaults by period: `day` 15, `month` 6, `quarter` 4. The page passes the daily limit so the chart can mark days over it.
4. Monthly stats: `getMonthlyStats` (`GET /api/transactions/monthly-stats?months=`) is called by `usePeriodSummary` for `PeriodSummaryCard` (desktop) and `_mobile/MobilePeriodSummary`. The `MonthlyChart.tsx` component exists but is not rendered by the current page tree.
5. The limit itself is set on the profile page with `updateDailySpendingLimit` (`PUT /api/users/daily-spending-limit`, `UpdateDailySpendingLimitCommandHandler`).
6. `TransactionsController` maps the queries: `GetMonthlyStats` clamps `months` to 1 to 24; `GetSpendingStats` clamps `limit` in the controller to 1 to 90 for `day`, 1 to 24 for `month`, 1 to 12 for `quarter` and passes `period` through; `GetSpendingByGroup` takes an optional `month`; `GetDailySpendingLimit` takes no input.
7. `GetMonthlyStatsQueryHandler` loads the user's rows since the first local month and groups per month (UTC+7) into expense, income, debt increase and debt decrease. It removes both transfer legs (`SpendingRules.IsTransferLeg`) before expense and income. Expense uses `SpendingRules.IsSpending`, income uses `SpendingRules.IsIncome`, so balance adjustments are excluded. Debt increase and decrease still come from stored partner balance snapshots.
8. `GetSpendingStatsQueryHandler` loads negative rows in the local range and keeps `SpendingRules.IsSpending` (outgoing transfers and balance adjustments are dropped), then sums `abs(Amount)` per day, month or quarter bucket in UTC+7 (an unknown period means day).
9. By-group: `GroupStats` (the `history` day and by-group tabs on desktop and mobile) uses `useSpendingByGroup(month)`: `getSpendingByGroup` (`features/spending-groups/api/spendingGroups.ts`) calls `GET /api/transactions/spending-stats/by-group?month=YYYY-MM`, defaulting to the current UTC+7 month. `GetSpendingByGroupQueryHandler` parses the month (400 on a bad value), loads negative rows in the UTC+7 month, keeps `SpendingRules.IsSpending` for `total`, reports `SpendingRules.IsAdjustmentSpending` as `adjustmentTotal`, sums by `SpendingGroupId` and big group, and sets `ungroupedTotal = total - sum(bigGroups.total)`. Archived groups and big groups show only when their total is above 0. `GroupStats` owns the month with `currentMonth()` and `shiftMonth()`; `useSpendingByGroup` reloads on `subscribeToHistoryRefresh`.
10. `GetDailySpendingLimitQueryHandler` sums rows for the current UTC+7 day with its local `IsCountedSpending` (negative, not `IsBalanceAdjustment`, note does not start with `Transfer to ` using a case-sensitive ordinal match), excludes rows whose group belongs to a big group with `CountsTowardDailyLimit = false`, and counts ungrouped spending. It compares the sum with `User.DailySpendingLimitAmount` when `DailySpendingLimitEnabled`. The reply has `enabled`, `limitAmount`, `spentAmount`, `remainingAmount`, `overAmount`.

Timezone, as the code does it today:

| Place | Time basis |
|---|---|
| Spending stats, monthly stats, by-group stats, daily limit | UTC+7 by a literal `AddHours(7)` or an offset constant; range starts are converted back to UTC |
| Reminder job | fixed UTC+7 offset (flow 10) |
| Month lock on edit and delete | `Asia/Ho_Chi_Minh` zone, fixed UTC+7 fallback |
| Stored dates | UTC |

## 9. Push subscribe and test push

Purpose: register a browser for Web Push and prove it works. Rules: [05-push-and-reminders](backend/05-push-and-reminders.md). Service worker: [frontend 05](frontend/05-pwa-and-service-worker.md).

1. `frontend/src/app/(dashboard)/profile/page.tsx` renders `PushSettingsCard.tsx`, which uses `usePushNotifications` (`frontend/src/features/push/hooks/usePushNotifications.ts`).
2. On mount the hook registers `/sw.js` (`frontend/public/sw.js`) and reads the browser's current subscription to show on or off.
3. Enable: `Notification.requestPermission()`, then `getPushPublicKey` (`features/push/api/pushApi.ts`: `GET /api/push/public-key`, `GetPushPublicKeyQueryHandler`, which throws when the VAPID public key is missing), then `pushManager.subscribe` with `userVisibleOnly`.
4. `subscribeToPush(subscription, locale)` sends `POST /api/push/subscribe` with the subscription JSON (`endpoint`, `keys.p256dh`, `keys.auth`) plus `language`. The hook stores the locale in localStorage key `ma6-debt.push-language`.
5. `PushController.Subscribe` sends `SubscribePushCommand`. `SubscribePushValidator` exists (endpoint at most 2048 characters, both keys present, language only `vi` or `en` when given) but is never called, because `SubscribePushCommand` implements plain `IRequest`. The same holds for `UnsubscribePushValidator` and `UnsubscribePushCommand`. See the known gap in [03-api-and-errors](backend/03-api-and-errors.md).
6. `SubscribePushCommandHandler` upserts by `Endpoint`. A new row gets `Language` (default `vi`); an existing row is reassigned to the caller, gets new keys and `LastSeenAt`, and its language only when one was sent.
7. When the UI language changes later, an effect in the hook calls `subscribeToPush` again with the new locale (silent on failure), so each device keeps its own language.
8. Test push: the button calls `sendTest`: `POST /api/push/test`, `PushController.SendTest`, `SendTestPushCommandHandler`, `IPushNotificationService.SendTestNotificationAsync`.
9. That method builds one fixed English payload (`type` `push.test`, `url` `/profile`, two actions) and calls `SendToUserAsync` (`backend/src/Application/Common/Push/PushNotificationService.cs`). It throws when VAPID keys are missing.
10. `SendToUserAsync` loads the user's `PushSubscriptions` and sends to each one. HTTP 404 or 410 removes that row (saved once after the loop). Any other failure is logged by type and status only and the row stays. It returns the number sent.
11. A count of 0 makes the test throw `InvalidOperationException` (400, message about registering a device). Disable: `DELETE /api/push/subscribe` then the browser `unsubscribe()`.
12. Successful subscribe, unsubscribe and test calls are logged as `write` activity rows by `ActiveUserMiddleware`; `/api/push` is not a silent prefix.

```mermaid
sequenceDiagram
    participant B as Browser hook
    participant P as PushController
    participant S as PushNotificationService
    participant D as DB PushSubscriptions
    participant W as Push service
    B->>P: GET public-key
    B->>P: POST subscribe (subscription + language)
    P->>D: upsert by Endpoint
    B->>P: POST test
    P->>S: SendTestNotificationAsync
    S->>D: load user subscriptions
    S->>W: send payload (VAPID)
    W-->>S: 404 or 410
    S->>D: remove dead subscription
    S-->>P: sent count (0 means 400)
```

## 10. Log reminder and debt reminder

Purpose: a daily "log your spending" push and a weekly "check your debts" push, sent by the API on its own.

1. Settings UI: `PushSettingsCard.tsx` embeds `ReminderSettingsSection.tsx` (profile page), driven by `useReminderSettings` (`frontend/src/features/user/hooks/useReminderSettings.ts`). It shows a hint when this browser has no active push.
2. Load: `getReminderSettings`: `GET /api/users/reminder-settings`, `UsersController.GetReminderSettings`, `GetReminderSettingsQueryHandler`.
3. The form has two toggles, a time for each (`HH:mm`) and a weekday 0 to 6 for the debt reminder. Save stays disabled until the form is changed and both times are filled.
4. Save: `updateReminderSettings`: `PUT /api/users/reminder-settings` with five fields. `UpdateReminderSettingsValidator` exists (it requires `HH:mm` times and a valid weekday) but is never called, because `UpdateReminderSettingsCommand` implements plain `IRequest`; see the known gap in [03-api-and-errors](backend/03-api-and-errors.md). `UpdateReminderSettingsCommandHandler` writes the `User.LogReminder*` and `User.DebtReminder*` columns and leaves `LastSentOn` alone, so a change cannot cause a second send the same day.
5. Loop: `ReminderBackgroundService` (`backend/src/API/BackgroundServices/`, registered with `AddHostedService` in `Program.cs`) runs at start and then every 5 minutes with a `PeriodicTimer`, in a new DI scope. Each run calls `ReminderService.RunAsync`, then calls `ActivityLogCleanup.DeleteOldAsync` to delete `activity_logs` rows older than 30 days (`ActivityLogging.KeepDays`). A failed run is logged by error type only.
6. `ReminderService.RunAsync` (`backend/src/Application/Features/Reminders/ReminderService.cs`) returns at once when `IPushNotificationService.IsConfigured` is false. It computes the local date and time with a fixed UTC+7 offset and loads users with `LockedAt == null` and either reminder enabled. A locked account is skipped. Unlocking it allows reminders on the next due day.
7. Log decision: enabled, local time at or after `LogReminderTime`, `LogReminderLastSentOn` not today, and no transaction of the user with `CreatedAt` inside today's local day (any row, including transfers and adjustments).
8. Debt decision: enabled, today's weekday equals `DebtReminderDay`, time at or after `DebtReminderTime`, `DebtReminderLastSentOn` not today, and at least one non-deleted partner with a balance other than 0.
9. `ClaimAndSendAsync`: no subscription means skip without claiming. Otherwise `TryClaimAsync` writes `LastSentOn = today` first; `LastSentOn` is a concurrency token (`ApplicationDbContext`), so a second API instance gets `DbUpdateConcurrencyException` and sends nothing. Then `SendToUserAsync(userId, ReminderTexts.Log or ReminderTexts.Debt)` builds one payload per device language. A failure for one user is caught and logged, and the loop continues.
10. Payload (`ReminderTexts.cs`): `type`, `group`, `tag`, `url`, `title`, `body`. The log reminder opens `/quick-deduct`, the debt reminder `/partners`. No names or amounts.
11. Display: `push` in `frontend/public/sw.js` parses the JSON and calls `showNotification` (icon `/MA6.png`, the payload `tag`). `notificationclick` closes it, keeps only same-origin URLs (fallback `/dashboard`), focuses an open window whose URL matches exactly, else opens a new one.

```mermaid
sequenceDiagram
    participant U as Settings page
    participant A as UsersController
    participant L as ReminderBackgroundService
    participant R as ReminderService
    participant D as DB Users
    participant S as PushNotificationService
    participant W as sw.js
    U->>A: PUT /api/users/reminder-settings
    A->>D: save reminder columns
    loop every 5 minutes
        L->>R: RunAsync
        R->>D: users due now
        R->>D: claim LastSentOn (concurrency token)
        R->>S: SendToUserAsync(payload per language)
        S->>W: push event
        W->>W: showNotification, open url on click
    end
```

## 11. Mobile quick entry

Purpose: record a spend, income, debt or repayment, or move money between wallets from the mobile quick entry sheet. It reuses the existing adjustment, quick-deduct and transfer endpoints; there are no mobile-only endpoints.

1. Entry points call `openQuickEntry` from `MobileChromeContext` (`frontend/src/context/MobileChromeContext.tsx`) and store a `QuickEntryRequest` (`mode`, optional `walletId`, `partnerId` and `amount`). `MobileBottomNav` opens `mode: "out"` from its centre button; the transfer row of `MobileMoreSheet` opens `mode: "move"`; `MobileWalletActionSheet` opens spend or move with that wallet; the repay button on `MobilePartnerDetailScreen` opens `mode: "repay"` with partner and amount. On mobile, `/quick-deduct` and `/transfer` render `MobileQuickRouteRedirect`, which opens `mode: "out"` or `"move"` and replaces the route with `/dashboard`.
2. `QuickEntrySheet` (`frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntrySheet.tsx`) is mounted once by the dashboard layout. It keeps the last request while the sheet slides out, then unmounts its body so closed sheets hold no fetches. The body loads `useWallets` and `useDebtPartners`, reads defaults with `readQuickEntryDefaults` (`defaultWalletId`, `defaultPartnerId`, `ma6.recentWalletIds`, `ma6.recentPartnerIds`), and falls back with `resolveDefaultId` (stored default, recent id, first eligible id).
3. State lives in `frontend/src/features/transaction/model/quickEntry.ts`: `createQuickEntryState`, `flipCell`, `pressKey`, `chooseSplit`, `validateQuickEntry`, `showsGroupField`, and `buildQuickEntryRequest`. Money and debt cells flip between Chi and Thu or between Tôi trả and Họ trả; split options are half, all or custom; `usePhysicalKeypad` maps physical digits and Backspace when the entry or custom split view is active. State also holds `groupId`, reset to null on a new entry.
4. `QuickEntryForm` renders `SpendingGroupField` when `showsGroupField(state)` is true: spend mode, or a debt split the user paid. Save: `useQuickEntrySave` (`frontend/src/app/(dashboard)/_mobile/quick-entry/useQuickEntrySave.ts`) branches on the `QuickEntryApiRequest` kind:
   - `adjustment` (`mode` `"out"` or `"in"`): `useCashAdjustmentSubmit().mutateAsync` calls `createCashAdjustment`, which sends `POST /api/transactions/adjustment` (flow 7). Direction is `Debit` for Chi and `Credit` for Thu; `buildQuickEntryRequest` adds `spendingGroupId` only on a `Debit` with a selected group.
   - `quickDeduct` (`mode` `"debt"` or `"repay"`): `useQuickDeductSubmit().mutateAsync` calls `quickDeductTransaction`, which sends `POST /api/transactions/quick-deduct` (flow 3). Paying for debt uses the Tôi trả/Họ trả payer mode and the split debt amount; the Tôi trả body may include `spendingGroupId` (flow 12). Repay sets the payer mode from the partner balance sign, sends `isRepayment: true` and marks the note with `withRepayMarker` (flow 5).
   - `transfer` (`mode` `"move"`): `createTransfer` (`frontend/src/features/transfers/api/transfers.ts`) sends `POST /api/transfers` with `fromWalletId`, `toWalletId`, `amount` and `note` (flow 6).
5. Results: the adjustment and quick-deduct hooks toast success or failure and call `notifyTransactionSubmitSuccess` (`frontend/src/features/transaction/hooks/useTransactionSubmit.ts`), which triggers wallets, debt partners and history refresh; the transfer path calls the same trigger and toasts `t.mobile.quick.transferSaved`. A quick-deduct reply may include a debt `notification.message`, shown by `QuickEntrySheet` as a toast description. On success the sheet records the recent wallet (and partner for quick deduct) and closes; on failure it stays open.

```mermaid
sequenceDiagram
    participant U as Mobile user
    participant C as MobileChromeContext
    participant S as QuickEntrySheet
    participant M as quickEntry model
    participant V as useQuickEntrySave
    participant A as API endpoints
    U->>C: openQuickEntry(mode)
    C->>S: QuickEntryRequest
    S->>M: buildQuickEntryRequest(state)
    S->>V: save(request)
    alt adjustment
        V->>A: POST /api/transactions/adjustment
    else quick deduct or repay
        V->>A: POST /api/transactions/quick-deduct
    else transfer
        V->>A: POST /api/transfers
    end
    A-->>S: ok, optional notification
    S->>C: closeQuickEntry()
```

## 12. Log spending with a group

Purpose: attach an optional spending group to money that leaves a wallet and read spending by group.

1. Group data and editing: `SpendingGroupField` and `SpendingGroupPicker` (`frontend/src/features/spending-groups/components/`) call `useSpendingGroups`, which sends `getSpendingGroups` -> `GET /api/spendinggroups`. `GetSpendingGroupsQueryHandler` calls `SpendingGroupRules.EnsureDefaultsAsync` (creates the four default big groups once per user when no big group rows exist), returns big groups and groups, up to 4 active suggested ids and the last active group id. The picker can create or edit big groups and groups through `BigGroupForm`, `GroupForm` and `PickerList` using `createBigGroup`, `updateBigGroup`, `createGroup` and `updateGroup`; it calls `triggerSpendingGroupsRefresh()`. `SpendingGroupField` shows suggested group chips for the selected value.
2. Entry forms: `QuickDebtForm` shows `SpendingGroupField` only when `PayerMode` is `ToiTra` and sends `spendingGroupId` only then. `AdjustmentForm` shows it only when direction is `Debit` and sends `spendingGroupId` only then. The mobile `QuickEntryForm` shows it when `showsGroupField(state)` is true (spend mode or a debt split the user paid), and `buildQuickEntryRequest` adds `spendingGroupId` only to those adjustment and quick-deduct bodies (flow 11).
3. Backend storage: `TransactionsController.QuickDeduct` and `.CashAdjustment` pass `SpendingGroupId` to their commands. `QuickDeductCommandHandler` stores it only when the wallet delta is negative; `CreateCashAdjustmentCommandHandler` stores it only when the signed amount is negative. On a stored group both handlers call `SpendingGroupRules.RequireAssignableAsync`: the group must belong to the user, be active and belong to an active big group (404 or 400 otherwise). `TransactionGroupInfo.FillAsync` fills `spendingGroupName`, `spendingGroupIcon` and `spendingGroupColor` (the big group color index) in the response.
4. Showing and editing: `HistoryRow` and `MobileHistoryRow` render `TransactionGroupTag` (group name, or the adjustment label when `isBalanceAdjustment`). The detail screens render `GroupCard` (desktop) and `MobileGroupRows` (mobile) with the group picker, a clear action and the adjustment switch. `useTransactionGroup` calls `changeTransactionGroup` -> `PUT /api/transactions/{id}/spending-group` or `setTransactionAdjustment` -> `PUT /api/transactions/{id}/balance-adjustment`, then reloads `getHistoryItem` and triggers history and wallet refresh. `ChangeSpendingGroupCommandHandler` accepts a non-null group only on `SpendingRules.CanHaveGroup` rows; `SetBalanceAdjustmentCommandHandler` rejects `true` on rows with a partner or a transfer leg. Neither checks the month lock, and neither moves a wallet or partner balance. `canChangeGroup` on the web hides the group control for a balance adjustment row.
5. By-group view: the history `Day` and `By group` tabs (desktop `HistoryPageContainer` with `Tabs`, mobile `MobileHistoryScreen` with `MobileChips`) render `GroupStats` for the group view. `GroupStats` owns the `YYYY-MM` month (`currentMonth`, `shiftMonth` in UTC+7), and `useSpendingByGroup` calls `getSpendingByGroup` -> `GET /api/transactions/spending-stats/by-group?month=` and reloads on `subscribeToHistoryRefresh`. `GetSpendingByGroupQueryHandler` returns `total`, `adjustmentTotal`, `ungroupedTotal` and big group and group totals for the UTC+7 month (flow 8).

## 13. Adjust a wallet

Purpose: set a wallet to the balance the user really has by adding one flagged correction row.

1. Web: on `/wallets/[id]`, `WalletOverviewCard` and `ChildWalletList` expose the adjust action and `frontend/src/app/(dashboard)/wallets/[id]/page.tsx` opens `AdjustBalanceDialog`. Mobile: `MobileWalletDetailScreen` exposes the action on the parent header and `MobileWalletActionSheet`, and renders `MobileAdjustBalanceSheet`. Both mount `useAdjustBalance` only while open.
2. `useAdjustBalance` (`frontend/src/features/wallet/hooks/useAdjustBalance.ts`) masks the input with `maskSignedAmount` (leading minus and comma thousands), compares the entered value with `wallet.balance` for the preview pill (`exact`, `less`, `more`) and enables save only when the difference is non-zero.
3. Save calls `adjustWalletBalance` (`frontend/src/features/spending-groups/api/spendingGroups.ts`): `POST /api/wallets/{id}/adjust-balance` with `{ actualBalance }`.
4. `WalletsController.AdjustBalance` sets `Id` from the route and `UserId` from the JWT `sub` claim, then sends `AdjustBalanceCommand`.
5. `AdjustBalanceCommandHandler` verifies the wallet belongs to the user (404 otherwise) and sums the wallet's rows as `previousBalance`. It computes `difference = ActualBalance - previousBalance`. When the difference is not 0 it adds one `Transaction` with `WalletId`, `Amount = difference` and `IsBalanceAdjustment = true` (no partner, group or note, default current date); when it is 0 it adds no row. It saves and returns `AdjustBalanceResponse` with `previousBalance`, `newBalance` and `difference`. The handler does not check `MonthLockPolicy`.
6. The hook toasts `t.spendingGroups.walletAdjust.done`, triggers wallet and history refresh, and closes the dialog or sheet.
7. Effect: the wallet balance is the sum of its rows, so it now equals `ActualBalance`. The correction row is excluded from spending, income and the daily limit by `SpendingRules`; by-group stats report it as `adjustmentTotal`. It can be marked or unmarked later through `PUT /api/transactions/{id}/balance-adjustment` (flow 12).

## 14. Presence heartbeat and admin polling

Purpose: keep last seen and the current page fresh from the user app, and show live account status and activity to an admin.

Presence heartbeat:

1. `frontend/src/app/(dashboard)/layout.tsx` calls `usePresence()` once. `presencePageForPath` (`frontend/src/features/presence/utils/mapPage.ts`) maps the pathname: `/`, `/dashboard`, `/wallets/dashboard` -> `home`; `/quick-deduct` -> `quick`; `/history*` -> `history`; `/wallets*` -> `wallets`; `/partners*` -> `partners`; `/transfer*` -> `transfers`; `/profile*` -> `profile`; `/help*` -> `help`; anything else -> `other`.
2. `usePresence` runs on each pathname change: sends immediately, starts a 60-second interval while `document.visibilityState` is `visible`, stops on hidden, and on becoming visible sends once and restarts. Cleanup clears the interval and removes the listener. `sendPresence` (`frontend/src/features/presence/api/presence.ts`) calls `apiFetch` with `POST /api/presence` and body `{ page }`; all failures are caught silently.
3. `PresenceController.Post` reads `sub` and `Device` from the `User-Agent`, then sends `UpdatePresenceCommand` (returns `IRequest<Unit>`, so `ValidationBehavior` runs `UpdatePresenceValidator`). An unknown page gets 400. The handler loads the user (404 if missing), adds a `view` activity row with page and device only when `LastSeenPage` changes, then writes `LastSeenAt = UtcNow`, `LastSeenPage` and `LastSeenDevice` through `SaveLastSeenAsync`. The action returns 204. `/api/presence` is a silent prefix for `ActiveUserMiddleware`, so it adds no `write` row.
4. `ActiveUserMiddleware` also touches `last_seen_at` and `last_seen_device` on any authenticated request at most once a minute (flow 1, common path). The admin account list uses these values plus live refresh tokens for status.

Admin accounts and activity polling:

5. `frontend/src/app/admin/layout.tsx` calls `useAdminGuard`, which calls `getProfile` (`GET /api/users/profile`): `isAdmin` true renders `AdminShell`; false replaces `/dashboard`; a failure replaces `/login`.
6. `AdminUsersView` keeps search input, status filter, expanded row, lock confirmation and busy id. `useDebouncedValue` delays search by 300 ms. `useAdminUsers(search, status)` sends `getAdminUsers` -> `GET /api/admin/users?search=&status=`. The first load shows the skeleton; every 15 seconds while visible it calls a silent reload that does not set loading and keeps the current rows. Hiding stops the timer; returning to visible runs one silent reload and restarts it. Lock or unlock calls the hook's silent refresh. `AdminFilterMenu` shows counts from `data.counts`; `AdminUsersView` sorts online rows first.
7. `GetAdminUsersQueryHandler` checks `AdminAccess.EnsureAdminAsync`, loads non-admin users, finds users with a refresh token that is not revoked and not expired, derives status (locked, signedOut, online within 2 minutes, today in UTC+7, idle), builds counts over all non-admin users, filters by status and by `AdminAccess.Matches` (fold without accents or case), and orders by last seen descending then name. The response contains no money, note, wallet or partner fields.
8. `AdminActivityView` and `useAdminActivity` send `getAdminActivity` -> `GET /api/admin/activity` with `search`, `type`, `userId`, `before` and `take=20`. `AdminActivityRow` shows time, user, action, optional page and device, grouped by day in UTC+7; `AdminFilterMenu` picks the type; "Xem thêm" reloads with `before` set to the last item's `createdAt`, deduplicates by id and stops when `hasMore` is false or no new row arrives. A `userId` query parameter opens a person filter (`name` supplies the label) with a clear button.
9. `GetAdminActivityQueryHandler` checks admin access, clamps `take` to 1 to 100, parses `type` case-insensitively as `ActivityType` (unknown type gives 400), filters by `userId` and `before` (UTC), loads user names, filters by search over name, email or username with `AdminAccess.Matches`, reads `take + 1` rows for `hasMore`, and returns type names in lowercase. Rows older than 30 days are deleted by `ActivityLogCleanup.DeleteOldAsync` in the reminder loop (flow 10).

## 15. Lock an account

Purpose: let an admin sign a user out everywhere and block every way back in until unlock.

1. In an expanded account row, `AdminUserExpanded` shows `Xem nhật ký` and `Khóa` (or `Mở khóa` when the row status is `locked`). `Khóa` asks once with an inline `role="alertdialog"` using `lockQuestion` (`Khóa {name}?`) and `lockWarning` (the Vietnamese text says the user is signed out now and cannot sign in again, data stays). Confirm calls `lockUser` in `AdminUsersView`; `Mở khóa` calls `unlockUser` without a confirmation. While busy the buttons disable.
2. `frontend/src/features/admin/api/adminApi.ts` sends `POST /api/admin/users/{id}/lock` or `POST /api/admin/users/{id}/unlock`. `AdminController` requires the `Admin` policy, sets `AdminId` from JWT `sub`, `TargetId` from the route and `Device` from the `User-Agent`, then sends `LockUserCommand` or `UnlockUserCommand`.
3. `LockUserCommandHandler` calls `AdminAccess.EnsureAdminAsync` (403 if not admin), loads the target (404 if missing), rejects an admin target with `InvalidOperationException` (400, `An admin account cannot be locked.`), returns if already locked, sets `LockedAt = UtcNow`, calls `RevokeAllRefreshTokensAsync(user.Id)`, writes an activity row of type `Locked` for the target with the admin's device, and saves once. `UnlockUserCommandHandler` checks admin access, loads the target, returns if not locked, clears `LockedAt`, writes an `Unlocked` row and saves once.
4. Lock effects: a correct-password login gets 401 with `errors.Unauthorized` `This account has been locked.` after the password check (flow 1); both login screens show `t.admin.loginLocked`. `RefreshCommandHandler` refuses a locked account even for a surviving token; the controller clears cookies and answers 401. `ActiveUserMiddleware` answers 401 with the locked message for a live access token. `ReminderService` skips users with `LockedAt != null` (flow 10).
5. Unlock restores access for future logins but does not recreate revoked refresh tokens: the user signs in again. Reminders resume on the next due day. Both actions appear in the activity feed (flow 14). After a successful call `AdminUsersView` toasts `lockedToast` or `unlockedToast` and calls the silent list refresh.

