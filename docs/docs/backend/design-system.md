# MA6 Debt Backend Design System

Backend rulebook for MA6 Debt. Read it before planning or coding backend/API/domain/persistence work. Most rules now live in [`docs/systemmd/`](../../systemmd/README.md), one home per rule. This file keeps the stack summary, security, testing and the agent checklist, and links to the rest. Keep backend changes consistent with these files unless the user explicitly approves a rule change.

## Where the rules live

| Topic | File |
|---|---|
| Layers, dependency direction, feature layout, background work | [`01-architecture-layers`](../../systemmd/backend/01-architecture-layers.md) |
| EF Core, naming, migrations, safe data changes | [`02-persistence-and-migrations`](../../systemmd/backend/02-persistence-and-migrations.md) |
| Routes, thin controllers, validation, error shape, user scope, origins | [`03-api-and-errors`](../../systemmd/backend/03-api-and-errors.md) |
| Payer modes, balances, spending, month lock, money safety | [`04-ledger-rules`](../../systemmd/backend/04-ledger-rules.md) |
| Push payloads, dead subscriptions, reminders | [`05-push-and-reminders`](../../systemmd/backend/05-push-and-reminders.md) |
| Definition of done | [`governance`](../../systemmd/governance.md) |

## Canonical backend stack

- Target framework: `.NET 9` / `net9.0`. Source: `backend/src/API/API.csproj`.
- HTTP: ASP.NET Core controllers. Use cases: CQRS with MediatR. Validation: FluentValidation through the MediatR pipeline. Source: `backend/src/Application/DependencyInjection.cs`.
- Auth: JWT Bearer. Persistence: EF Core with Npgsql PostgreSQL, snake_case via EFCore.NamingConventions. Source: `backend/src/Persistence/DependencyInjection.cs`.
- Errors: `GlobalExceptionHandler` shaped JSON. API docs: OpenAPI and Scalar in Development. Source: `backend/src/API/Program.cs`.

## Security rules

- Every user-owned resource is scoped to the authenticated user ([user scope](../../systemmd/backend/03-api-and-errors.md)).
- Authorization is explicit before returning or mutating wallets, partners, transactions, transfers, profile data or preferences.
- No real secrets in docs, examples, tests, logs, source comments, seed data or config snippets.
- Raw SQL is exceptional. If used, it is parameterized, justified and reviewed.
- Logs help debugging without exposing passwords, tokens, full connection strings, push endpoints or sensitive financial details.

## Testing and verification

- Business logic changes need unit, handler-level or integration tests. Validation changes need accepted and rejected input tests.
- Auth and ownership changes need tests proving one user cannot access another user's data.
- Money and debt changes need tests for decimal precision, before/after audit values, success paths and failure paths.
- Persistence changes need migration verification and snake_case confirmation.
- Docs-only changes use readback, path checks, targeted grep and diff validation.

## Agent pre-work checklist

- Read `AGENTS.md` and `docs/systemmd/README.md`, then the backend files above that match the change.
- Use GitNexus first to find related routes, handlers, entities and callers. Run impact analysis before editing a symbol.
- Identify which layer owns the change before editing.
- Reject designs that put business logic in a controller, access DbContext from a controller, skip user scope, leak secrets, use unparameterized SQL or mutate money silently.

## Quick rule

If a backend change cannot answer "which layer owns this, how is user scope enforced, how are errors shaped, how is money and debt consistency preserved, and how is it tested", it is not ready to code.
