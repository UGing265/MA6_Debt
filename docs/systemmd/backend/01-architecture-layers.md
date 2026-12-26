# Backend Architecture Layers

Clean Architecture on .NET 9. Four projects under `backend/src`, one test project under `backend/tests`. Solution: `backend/MA6_Debt.sln`. Entities and tables: [07-data-model](07-data-model.md). Endpoints: [06-api-catalog](06-api-catalog.md).

## Folder tree

```text
backend/
  MA6_Debt.sln
  Dockerfile
  src/
    API/                      web host (net9.0)
      Program.cs              composition root, middleware order
      AdminBootstrap.cs       marks an existing account as admin from Admin:Username
      Auth/                   AuthCookieOptions.cs, AuthPolicies.cs
      BackgroundServices/     ReminderBackgroundService.cs
      Contracts/              Presence/, Transactions/ (QuickDeduct, Update, CashAdjustment, SpendingGroup bodies), Transfers/
      Controllers/            Admin, Auth, DebtPartners, Presence, Push, SpendingGroups, Transactions, Transfers, Users, Wallets
      Middleware/             ActiveUserMiddleware.cs, GlobalExceptionHandler.cs
    Application/
      DependencyInjection.cs  MediatR, validators, services
      Common/                 Behaviors, ClientDevice.cs, Email, Exceptions (ForbiddenException), Interfaces, Locking, Push, Security (ActivityLogging, ActivityLogCleanup, UserSessionGuard), PagedResult.cs
      Features/<Area>/<UseCase>/   Command or Query, Handler, Validator, DTOs
    Domain/
      Entities/               11 entity classes plus ActivityType enum, no logic beyond defaults
    Persistence/
      Data/                   ApplicationDbContext.cs
      Migrations/             EF migrations and the model snapshot
      DependencyInjection.cs  Npgsql, snake_case, IApplicationDbContext
  tests/Application.Tests/    xUnit: AdminAndSessionTests, DebtLedgerTests, PasswordChangeSessionTests, PushNotificationServiceTests, ReminderTests, SpendingGroupTests, SpendingStatsRulesTests, StatsPinTests, helpers
```

## Layers

| Project | Responsibility | Belongs here | Must never be here |
|---|---|---|---|
| `API` | HTTP surface and host | Controllers, request contracts, cookies, CORS, origin check, error handler, startup, background loop | Business rules, EF queries, balance math |
| `Application` | Use cases | Commands, queries, handlers, validators, DTOs, `TransactionLedger`, `ReminderService`, interfaces for external services | ASP.NET types, EF configuration, concrete infrastructure |
| `Domain` | Core data shape | Entity classes and their defaults | HTTP contracts, DbContext, MediatR |
| `Persistence` | Storage | `ApplicationDbContext`, migrations, Npgsql setup | HTTP contracts, use-case decisions |

Allowed references (from the `.csproj` files):
- `API` references `Application` and `Persistence`.
- `Application` references `Domain`.
- `Persistence` references `Application` (to implement `IApplicationDbContext`).
- `Domain` references nothing.
- `Application.Tests` references `Persistence` (which brings `Application` and `Domain`) and uses the EF InMemory provider.

Handlers depend on `IApplicationDbContext`, never on `ApplicationDbContext`. Source: `Application/Common/Interfaces/IApplicationDbContext.cs`, `Persistence/DependencyInjection.cs`.

## Startup and middleware order

Source: `backend/src/API/Program.cs`.
1. Services: CORS policy `AllowReactApp`, controllers, `AddAuthorization(AuthPolicies.Register)`, OpenAPI, ProblemDetails, `GlobalExceptionHandler`, `AddPersistenceServices`, `AddApplicationServices`, `ReminderBackgroundService`, JWT Bearer.
2. After `Build()`: apply pending migrations in every environment. Then, in Development only, create the local test accounts if missing: `admin` is an ordinary account with sample wallets and one partner, and `sysadmin` is an admin account that owns no wallets. Source: `API/DevelopmentTestAccount.cs`.
3. `AdminBootstrap.Apply` runs in every environment. It marks the existing account named by config key `Admin:Username` as admin, only when that account exists, is not already admin and owns no wallets. Source: `API/AdminBootstrap.cs`, `Persistence/Data/ApplicationDbContext.cs`.
4. Pipeline in this order: OpenAPI and Scalar (Development only), HSTS (non-Development), `UseHttpsRedirection`, `UseCors`, the trusted `Origin` check for POST, PUT, PATCH and DELETE, `UseExceptionHandler`, `UseAuthentication`, `UseMiddleware<ActiveUserMiddleware>`, `UseAuthorization`, `MapControllers`.
5. `ActiveUserMiddleware` runs after authentication. For a request with a valid `sub` claim it reads the user row once: a missing user or `locked_at` answers 401 with the error shape, even with a live access token. Otherwise it puts `is_admin` in `HttpContext.Items[ActiveUserKeys.IsAdmin]`, writes last seen at most once a minute, and after a successful POST, PUT, PATCH or DELETE outside `/api/auth`, `/api/presence` and `/api/admin` adds one `ActivityLog` row of type `Write`. Source: `API/Middleware/ActiveUserMiddleware.cs`, `Application/Common/Security/UserSessionGuard.cs`.

## How one request travels

Example: `POST /api/transactions/quick-deduct`.
1. The browser calls `apiFetch` (`frontend/src/lib/apiClient.ts`) with the cookie or bearer token.
2. CORS and the origin check pass. JWT Bearer reads the token from the header or the access token cookie.
3. `ActiveUserMiddleware` reads the user row. Locked or missing users get 401. Active users get `IsAdmin` in `HttpContext.Items`, a last seen write at most once a minute, and after a successful write one `ActivityLog` row.
4. `UseAuthorization` checks the controller policy (`Member`, `Admin` or plain authenticated). A failed policy answers 403.
5. `TransactionsController.QuickDeduct` binds `QuickDeductRequest`, reads the user id from the `sub` claim and builds `QuickDeductCommand`.
6. `IMediator.Send` runs `ValidationBehavior`, which runs `QuickDeductValidator`. A failure throws `ValidationException`. `ValidationBehavior` only covers `IRequest<TResponse>` commands; see the known gap in [03-api-and-errors](03-api-and-errors.md).
7. `QuickDeductCommandHandler.Handle` loads the wallet and partner through `IApplicationDbContext`, asks `TransactionLedger` for the deltas, adds a `Transaction`, updates the partner balance and calls `SaveChangesAsync`.
8. The handler returns `QuickDeductResponse`. The controller returns it with the success status.
9. Any exception on the way is turned into the JSON error shape by `GlobalExceptionHandler` ([03-api-and-errors](03-api-and-errors.md)).

## Application features

Each row is a folder under `backend/src/Application/Features/`. One use case folder equals one endpoint, so the use-case counts match [06-api-catalog](06-api-catalog.md).

| Area | Use cases | Count |
|---|---|---|
| `Admin` | `GetAdminUsers`, `GetAdminActivity`, `LockUser`, `UnlockUser` | 4 |
| `Auth` | `Login`, `Register`, `Refresh`, `Logout`, `ForgotPassword`, `ResetPassword` | 6 |
| `DebtPartners` | `CreateDebtPartner`, `GetDebtPartners`, `GetDebtPartnerById`, `UpdateDebtPartner`, `DeleteDebtPartner` | 5 |
| `Presence` | `UpdatePresence` | 1 |
| `Push` | `GetPublicKey`, `Subscribe`, `Unsubscribe`, `SendTest` | 4 |
| `SpendingGroups` | `GetSpendingGroups`, `CreateBigGroup`, `UpdateBigGroup`, `CreateSpendingGroup`, `UpdateSpendingGroup` | 5 |
| `Transactions` | `QuickDeduct`, `CashAdjustment`, `GetTransactions`, `GetTransactionById`, `UpdateTransaction`, `ChangeSpendingGroup`, `SetBalanceAdjustment`, `DeleteTransaction`, `GetMonthlyStats`, `GetSpendingStats`, `GetSpendingByGroup`, `GetDailySpendingLimit` | 12 |
| `Transfers` | `CreateTransfer`, `GetTransfers`, `GetTransferById` | 3 |
| `Users` | `GetProfile`, `UpdateProfile`, `ChangePassword`, `GetUserPreferences`, `UpdateDefaultWallet`, `UpdateDefaultPartner`, `UpdateDailySpendingLimit`, `GetReminderSettings`, `UpdateReminderSettings` | 9 |
| `Wallets` | `CreateWallet`, `GetWallets`, `GetWalletById`, `UpdateWallet`, `AdjustBalance`, `DeleteWallet` | 6 |
| `Reminders` | no MediatR use case: `ReminderService`, `ReminderTexts`, `ReminderTime`, run by a background loop | 0 |
| Total | one use case folder per endpoint | 55 |

Shared helpers outside a use case: `TransactionLedger.cs`, `SpendingRules.cs`, `TransactionGroupInfo.cs` and `TransactionDto.cs` (with `PayerMode`) in `Features/Transactions/`, `SpendingGroupRules.cs` and `SpendingGroupValidation.cs` in `Features/SpendingGroups/`, `AdminAccess.cs` in `Features/Admin/`, and `Application/Common/*` (`ClientDevice`, security helpers, exceptions).

## Background work

- The loop stays in `API`, the logic in `Application`. `ReminderBackgroundService` wakes every 5 minutes, calls `ReminderService.RunAsync` and then `DeleteOldAsync` from `ActivityLogCleanup` to remove `activity_logs` rows older than 30 days. See [05-push-and-reminders](05-push-and-reminders.md).
- Time comes from an injected `TimeProvider` where logic needs tests. Source: `ReminderService` constructor.

## Tests

- Handler-level tests with xUnit and the EF InMemory provider. Only external clients are faked. Source: `backend/tests/Application.Tests/LedgerWorld.cs`, `FakePushClient.cs`.
- Test files: `AdminAndSessionTests.cs`, `DebtLedgerTests.cs`, `PasswordChangeSessionTests.cs`, `PushNotificationServiceTests.cs`, `ReminderTests.cs`, `SpendingGroupTests.cs`, `SpendingStatsRulesTests.cs`, `StatsPinTests.cs`.
- A change to money, validation, ownership or a background job ships with a test. See [08-coding-rules](08-coding-rules.md).

## Known gaps

- `PayerMode` is declared in `Application/Features/Transactions/TransactionDto.cs`, not in `Domain`, while `Domain/Entities/Transaction.cs` stores it as `int?`.
- Some handlers hold big EF queries inline (`GetTransactionsQueryHandler.cs`, about 230 lines). There is no repository layer, by choice: the DbContext is the unit of work.
- `ValidationBehavior` only runs for `IRequest<TResponse>`, so validators of plain `IRequest` commands never run. See the known gap in [03-api-and-errors](03-api-and-errors.md).
