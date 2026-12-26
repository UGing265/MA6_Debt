# Backend Coding Rules

Rules the current code follows. Where a rule already has a home, this file links to it. Where the code breaks a rule, it is listed under Known gaps.

## Naming and files

- C# names are `PascalCase`, private fields `_camelCase`, interfaces start with `I`. Database names are `snake_case`: see [02-persistence-and-migrations](02-persistence-and-migrations.md).
- Namespace equals folder path: `Application.Features.Wallets.CreateWallet` lives in `backend/src/Application/Features/Wallets/CreateWallet/`.
- One class per file, file name equals class name: `CreateWalletCommand.cs`, `CreateWalletCommandHandler.cs`, `CreateWalletValidator.cs`.
- Suffixes: `...Command` writes, `...Query` reads, `...CommandHandler` or `...QueryHandler` handles it, `...Validator` validates it, `...Dto` or `...Response` is what leaves the use case, `...Request` is an API body in `API/Contracts/`.
- Controllers are `<Resource>Controller`, one per resource, route `api/[controller]`. See [03-api-and-errors](03-api-and-errors.md).
- Folder placement and layer limits: [01-architecture-layers](01-architecture-layers.md).

## The use-case pattern

1. Command or query: a plain class that implements `IRequest` or `IRequest<T>` and carries `UserId` plus the fields it needs.
2. Validator: FluentValidation, next to the command. Runs before the handler through `ValidationBehavior` only when the command implements `IRequest<TResponse>`. Plain `IRequest` commands skip it; see the known gap in [03-api-and-errors](03-api-and-errors.md).
3. Handler: one `Handle` method, injects `IApplicationDbContext` (and nothing from ASP.NET), ends with one `SaveChangesAsync`.
4. DTO: handlers return DTOs or responses, never tracked entities.
5. Controller: builds the command, calls `_mediator.Send`, returns the status.

Example, a complete small use case: `backend/src/Application/Features/Users/UpdateDefaultWallet/UpdateDefaultWalletCommandHandler.cs`. It loads the user, checks the wallet belongs to that user (`w.UserId == request.UserId`), throws `NotFoundException` otherwise, sets the field and saves.

## Async and cancellation

- Handlers are `async Task` and pass the `CancellationToken` to every EF call (`ToListAsync(cancellationToken)`, `SaveChangesAsync(cancellationToken)`).
- Never block on async code (`.Result`, `.Wait()`).
- Catch cancellation last, or not at all: real cancellation of the caller's token must propagate. See [05-push-and-reminders](05-push-and-reminders.md).

## Money and time

- Money, debt and balances are `decimal`. Never `double` or `float`. Balance math: only [04-ledger-rules](04-ledger-rules.md) and `TransactionLedger`.
- Spending and income classification: use `SpendingRules` in `Application/Features/Transactions/SpendingRules.cs`. The daily limit keeps its own `IsCountedSpending` for the old case-sensitive transfer note; see [04-ledger-rules](04-ledger-rules.md).
- Dates are stored in UTC. Business days and months follow UTC+7 where the code converts at the edge. The exact places and the one place that still uses UTC are in [04-ledger-rules](04-ledger-rules.md), section "Time and locked months".
- Take "now" from `DateTime.UtcNow` or an injected `TimeProvider`. Never `DateTime.Now`.

## User scope, errors and validation

- User id comes from the JWT `sub` claim only and is part of every command and query. Every EF query on user data filters by it. See [03-api-and-errors](03-api-and-errors.md).
- A missing row and another user's row both throw `NotFoundException`.
- Business rule violation: `InvalidOperationException` with a client-safe message. Permission failure: `ForbiddenException` (403). Never return or log stack traces to clients.

## Logging

- Log ids, counts, error types and HTTP status. Never log passwords, tokens, push endpoints, keys, payloads, amounts or partner names. Source of the pattern: `Application/Common/Push/PushNotificationService.cs`, `Application/Features/Reminders/ReminderService.cs`.
- Activity feed rows come from `ActivityLogging.LogActivity` (`Application/Common/Security/ActivityLogging.cs`). They store only the user id, type, coarse device kind and optional page key. Never money, notes, wallet names or partner names. Rows are kept 30 days by `ActivityLogCleanup.DeleteOldAsync` in the reminder loop.
- Use structured templates (`"... {UserId}"`), not string concatenation.

## Tests

- Test project: `backend/tests/Application.Tests`. Tests call real handlers with the EF InMemory provider. Only external clients are faked (`FakePushClient`).
- Name tests for the behavior (`ChangingOnlyThePartnerKeepsTheStoredAmountOfAnOldRow`).
- Required for new logic: accepted and rejected validator input, another user's data blocked, money before and after values. Definition of done: [governance](../governance.md).

## Known gaps

- Handlers do not log. Only `ReminderService` and `PushNotificationService` use `ILogger`, so most use cases leave no trace except the error handler's warnings. Successes are recorded only as activity feed rows.
- Handlers return different result shapes (`...Dto`, `...Response`, bare `Task`) without a fixed rule beyond "never an entity".
- Time conversion is repeated as literals instead of one helper. See [04-ledger-rules](04-ledger-rules.md).
- Tests cover the ledger, stats, spending groups, admin and session rules, password change session behavior, push and reminders. Wallet CRUD, partner CRUD and transfers have no tests.
- `ValidationBehavior` does not run for plain `IRequest` commands. See the known gap in [03-api-and-errors](03-api-and-errors.md).
