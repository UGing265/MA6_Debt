# Backend Architecture Layers

Clean Architecture on .NET 9. Four projects under `backend/src`, one test project under `backend/tests`. Solution: `backend/MA6_Debt.sln`.

## Layers and dependency direction

| Project | Owns | Must not own |
|---|---|---|
| `API` | Controllers, request contracts, auth cookies, middleware, startup, background loop | Business rules, EF queries, balance math |
| `Application` | Commands, queries, handlers, validators, use-case orchestration, interfaces | ASP.NET controller concerns, EF configuration |
| `Domain` | Entities | HTTP contracts, DbContext |
| `Persistence` | `ApplicationDbContext`, migrations, Npgsql setup | HTTP contracts, use-case decisions |

- Direction: `API -> Application -> Domain`, and `API -> Persistence -> Application`. Domain references nothing. Source: `<ProjectReference>` entries in `backend/src/API/API.csproj`, `Application/Application.csproj`, `Persistence/Persistence.csproj`.
- Composition root is `backend/src/API/Program.cs`: `AddPersistenceServices` then `AddApplicationServices`.
- Handlers depend on `IApplicationDbContext`, never on `ApplicationDbContext`. Source: `backend/src/Application/Common/Interfaces/IApplicationDbContext.cs`, `Persistence/DependencyInjection.cs`.

## Feature layout in Application

- One folder per use case: `backend/src/Application/Features/<Area>/<UseCase>/` holding `<UseCase>Command` or `Query`, its `...Handler` and its `...Validator`. Example: `Features/Transactions/QuickDeduct/`.
- Areas today: `Auth`, `DebtPartners`, `Push`, `Reminders`, `Transactions`, `Transfers`, `Users`, `Wallets`.
- Cross-feature helpers live in `Application/Common/` (`Behaviors`, `Exceptions`, `Interfaces`, `Locking`, `Push`, `Email`).
- Every request goes through MediatR. Validators run first through `ValidationBehavior`. Source: `Application/DependencyInjection.cs`, `Application/Common/Behaviors/ValidationBehavior.cs`.
- A use case returns a DTO or result type, never a tracked EF entity.

## Background work

- Long-running jobs keep their loop in `API` and their logic in `Application`. Example: `API/BackgroundServices/ReminderBackgroundService.cs` only wakes up and calls `Application/Features/Reminders/ReminderService.cs`.
- Time comes from an injected `TimeProvider`, never from `DateTime.UtcNow` inside logic that needs tests. Source: `ReminderService` constructor.

## Tests

- Handler-level tests with xUnit and the EF InMemory provider, fakes only for external clients. Source: `backend/tests/Application.Tests/LedgerWorld.cs`, `FakePushClient.cs`.
- Rule: a change to money, validation, ownership or a background job ships with a test.

## Known gaps

- `PayerMode` is declared in `Application/Features/Transactions/TransactionDto.cs`, not in `Domain`, while `Domain.Entities.Transaction.PayerMode` is a plain `int?` (`Domain/Entities/Transaction.cs`).
- Several handlers run big EF queries inline (`GetTransactionsQueryHandler.cs` is the largest at about 230 lines). There is no repository layer, by choice: the DbContext is the unit of work.
