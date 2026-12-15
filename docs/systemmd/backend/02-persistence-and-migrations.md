# Persistence and Migrations

EF Core with Npgsql (PostgreSQL). Everything lives in `backend/src/Persistence`.

## Rules

- Database names are `snake_case`, C# names are `PascalCase`. The mapping is automatic: `UseSnakeCaseNamingConvention()`. Never hand-write a column name that fights it. Source: `Persistence/DependencyInjection.cs`.
- Money, debt and balances are `decimal` in C# and `numeric` in PostgreSQL. Never `double` or `float`. Source: `Domain/Entities/Transaction.cs`, `Persistence/Migrations/ApplicationDbContextModelSnapshot.cs`.
- Entity setup, defaults, query filters and concurrency tokens go in `OnModelCreating`. Source: `Persistence/Data/ApplicationDbContext.cs`.
- Soft delete exists only for `DebtPartner` (`IsDeleted` plus a global query filter). Any query that must see deleted partners uses `IgnoreQueryFilters()` on purpose. Source: `ApplicationDbContext.cs`, `Domain/Entities/DebtPartner.cs`.
- Wallet balance is not a column. It is the sum of the wallet's `Transaction.Amount`. Source: `Application/Features/Wallets/GetWallets/`.
- A "claim" that must happen once (for example the daily reminder) uses a concurrency token, so a second instance fails on save. Source: `LogReminderLastSentOn` in `ApplicationDbContext.cs`.
- Schema changes need one migration with a clear name, created from `backend/src/Persistence/Migrations`. Never edit an applied migration. Never hand-edit the snapshot.
- Handlers never call `Migrate`, and code never drops data silently.

## Migrations and startup

- Add: `dotnet ef migrations add <Name> -s src/API -p src/Persistence` from `backend/`. Apply: `dotnet ef database update -s src/API -p src/Persistence`. Source: `docs/docs/development.md`.
- Every environment, Production included, applies pending migrations at startup. A failed migration stops the API from starting. Back up the production database before deploying a version that adds migrations. Source: `API/Program.cs` ("Apply pending migrations" block).
- `has-pending-model-changes` must report no changes before a migration is handed over.
- Generate and review migrations in a copy of the project when the real database, API process or `appsettings` must not be touched. Use dummy connection values, never real ones.

## Changing data that exists

Applies to every `UPDATE`, `DELETE`, data migration and backfill on a database with real rows.

1. Back up first. Name the backup.
2. Show the exact SQL (the script, not a description) and the row count it will touch.
3. Wait for the user's approval.
4. Make it idempotent: running it twice must not change data twice.
5. Rows written under old rules keep working in code. Do not rewrite history to match a new rule when code can read both. Example: [old mode 1 rows](04-ledger-rules.md).

## Known gaps

- The migration history contains two early migrations from the first week (`InitialCreate`, `initDB`) and one with a hyphen in its name (`transfer-wallet`). Do not rename them, they are applied.
