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
      Auth/                   AuthCookieOptions.cs
      BackgroundServices/     ReminderBackgroundService.cs
      Contracts/              Transactions/ (QuickDeduct, Update, CashAdjustment requests), Transfers/
      Controllers/            Auth, DebtPartners, Push, Transactions, Transfers, Users, Wallets
      Middleware/             GlobalExceptionHandler.cs
    Application/
      DependencyInjection.cs  MediatR, validators, services
      Common/                 Behaviors, Email, Exceptions, Interfaces, Locking, Push, Security, PagedResult.cs
      Features/<Area>/<UseCase>/   Command or Query, Handler, Validator, DTOs
    Domain/
      Entities/               8 entity classes, no logic beyond defaults
    Persistence/
      Data/                   ApplicationDbContext.cs
      Migrations/             EF migrations and the model snapshot
      DependencyInjection.cs  Npgsql, snake_case, IApplicationDbContext
  tests/Application.Tests/    xUnit: DebtLedgerTests, PushNotificationServiceTests, ReminderTests, helpers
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
1. Services: CORS policy `AllowReactApp`, controllers, OpenAPI, ProblemDetails, `GlobalExceptionHandler`, `AddPersistenceServices`, `AddApplicationServices`, `ReminderBackgroundService`, JWT Bearer.
2. After `Build()`: apply pending migrations only in Development and Staging. Then, in Development only, create the local test account if it is missing: `admin` / `Admin123`, with sample wallets and one partner. It is an ordinary account, not a role. Source: `API/DevelopmentTestAccount.cs`.
3. Pipeline in this order: OpenAPI and Scalar (Development only), HSTS (non-Development), `UseHttpsRedirection`, `UseCors`, the trusted `Origin` check for POST, PUT, PATCH and DELETE, `UseExceptionHandler`, `UseAuthentication`, `UseAuthorization`, `MapControllers`.

## How one request travels

Example: `POST /api/transactions/quick-deduct`.
1. The browser calls `apiFetch` (`frontend/src/lib/apiClient.ts`) with the cookie or bearer token.
2. CORS and the origin check pass. JWT Bearer reads the token from the header or the access token cookie.
3. `TransactionsController.QuickDeduct` binds `QuickDeductRequest`, reads the user id from the `sub` claim and builds `QuickDeductCommand`.
4. `IMediator.Send` runs `ValidationBehavior`, which runs `QuickDeductValidator`. A failure throws `ValidationException`.
5. `QuickDeductCommandHandler.Handle` loads the wallet and partner through `IApplicationDbContext`, asks `TransactionLedger` for the deltas, adds a `Transaction`, updates the partner balance and calls `SaveChangesAsync`.
6. The handler returns `QuickDeductResponse`. The controller returns it with the success status.
7. Any exception on the way is turned into the JSON error shape by `GlobalExceptionHandler` ([03-api-and-errors](03-api-and-errors.md)).

## Application features

Each row is a folder under `backend/src/Application/Features/`. One use case folder equals one endpoint, so the use-case counts match [06-api-catalog](06-api-catalog.md).

| Area | Use cases | Count |
|---|---|---|
| `Auth` | `Login`, `Register`, `Refresh`, `Logout`, `ForgotPassword`, `ResetPassword` | 6 |
| `DebtPartners` | `CreateDebtPartner`, `GetDebtPartners`, `GetDebtPartnerById`, `UpdateDebtPartner`, `DeleteDebtPartner` | 5 |
| `Push` | `GetPublicKey`, `Subscribe`, `Unsubscribe`, `SendTest` | 4 |
| `Transactions` | `QuickDeduct`, `CashAdjustment`, `GetTransactions`, `GetTransactionById`, `UpdateTransaction`, `DeleteTransaction`, `GetMonthlyStats`, `GetSpendingStats`, `GetDailySpendingLimit` | 9 |
| `Transfers` | `CreateTransfer`, `GetTransfers`, `GetTransferById` | 3 |
| `Users` | `GetProfile`, `UpdateProfile`, `ChangePassword`, `GetUserPreferences`, `UpdateDefaultWallet`, `UpdateDefaultPartner`, `UpdateDailySpendingLimit`, `GetReminderSettings`, `UpdateReminderSettings` | 9 |
| `Wallets` | `CreateWallet`, `GetWallets`, `GetWalletById`, `UpdateWallet`, `DeleteWallet` | 5 |
| `Reminders` | no MediatR use case: `ReminderService`, `ReminderTexts`, `ReminderTime`, run by a background loop | 0 |

Shared helpers outside a use case: `TransactionLedger.cs` and `TransactionDto.cs` (with `PayerMode`) in `Features/Transactions/`, and `Application/Common/*`.

## Background work

- The loop stays in `API`, the logic in `Application`. `ReminderBackgroundService` only wakes every 5 minutes and calls `ReminderService.RunAsync`. See [05-push-and-reminders](05-push-and-reminders.md).
- Time comes from an injected `TimeProvider` where logic needs tests. Source: `ReminderService` constructor.

## Tests

- Handler-level tests with xUnit and the EF InMemory provider. Only external clients are faked. Source: `backend/tests/Application.Tests/LedgerWorld.cs`, `FakePushClient.cs`.
- A change to money, validation, ownership or a background job ships with a test. See [08-coding-rules](08-coding-rules.md).

## Known gaps

- `PayerMode` is declared in `Application/Features/Transactions/TransactionDto.cs`, not in `Domain`, while `Domain/Entities/Transaction.cs` stores it as `int?`.
- Some handlers hold big EF queries inline (`GetTransactionsQueryHandler.cs`, about 230 lines). There is no repository layer, by choice: the DbContext is the unit of work.
