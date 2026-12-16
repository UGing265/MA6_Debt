# Governance

How a change moves from idea to done, and which file owns which standard.

## New feature steps

1. Read `AGENTS.md`, [README](README.md) and the files for the area. Pass this requirement on to every subagent and worker.
2. Use GitNexus to find related handlers, routes, components and callers. Run impact analysis before editing a symbol and report HIGH or CRITICAL risk before proceeding. Source: `AGENTS.md`.
3. For anything larger than one file, write a plan in `docs/plans/<timestamp>-<name>/plan.md`. Reports go in the same folder.
4. Identify the owning layer first ([backend layers](backend/01-architecture-layers.md)) or the owning feature folder ([frontend folders](frontend/01-architecture-and-folders.md)).
5. Implement the smallest change that solves the whole task. No new dependency without asking the user.
6. Update the docs that describe the changed behavior in the same change.
7. Verify, then report what you ran and what you did not.

## Definition of done

Backend:
- Builds with `dotnet build backend/MA6_Debt.sln` and tests pass with `dotnet test backend/tests/Application.Tests`.
- Business logic, validators and user scope have tests (accepted and rejected input, another user's data blocked). Money changes also test before/after values. Source: `backend/tests/Application.Tests/DebtLedgerTests.cs`.
- OpenAPI/Scalar stays correct when an endpoint changes (`[ProducesResponseType]` on actions, see `backend/src/API/Controllers/PushController.cs`).
- Schema change: one EF migration, snake_case names, checked per [persistence rules](backend/02-persistence-and-migrations.md).

- An endpoint, entity, page or flow changes together with its catalog: update `backend/06-api-catalog.md`, `backend/07-data-model.md`, `frontend/06-page-and-feature-catalog.md` or `flows.md` in the same change, and recount `README.md` (commands are in that file).

Frontend:
- New UI copy exists in both languages in `frontend/src/lib/i18n.ts`.
- `pnpm lint` and `pnpm build` run in `frontend/` for the touched code (scripts in `frontend/package.json`). Pre-existing failures are reported, not hidden.
- UI is checked in a browser for the touched screen, including loading, empty and error states, on a phone-width viewport.

Both:
- Small focused commits. Never commit, push, reset or checkout unless the user asked.
- No secrets, tokens, VAPID values, connection strings or user data in code, docs or logs.

## Which file to update

| Standard changed | Update |
|---|---|
| Layers, feature layout, dependency direction | `backend/01-architecture-layers.md` |
| EF, naming, migrations, data safety | `backend/02-persistence-and-migrations.md` |
| Routes, validation, error shape, origins | `backend/03-api-and-errors.md` |
| Payer modes, balances, spending, month lock | `backend/04-ledger-rules.md` |
| Push payloads, reminders, subscriptions | `backend/05-push-and-reminders.md` |
| Added, changed or removed endpoint | `backend/06-api-catalog.md`, counts in `README.md`, and `flows.md` if a flow changes |
| Added, changed or removed entity, column, relation or migration | `backend/07-data-model.md` |
| Added, changed or removed use case folder or layer rule | `backend/01-architecture-layers.md` |
| Naming, pattern, async, logging or test conventions | `backend/08-coding-rules.md` |
| Added, changed or removed page or feature module | `frontend/06-page-and-feature-catalog.md`, counts in `README.md`, and `flows.md` if a flow changes |
| Folder layout, routes, data fetching, PWA, frontend conventions | [01](frontend/01-architecture-and-folders.md), [02](frontend/02-layout-and-navigation.md), [04](frontend/04-data-fetching-and-state.md), [05](frontend/05-pwa-and-service-worker.md), and `frontend/07-coding-rules.md` |
| Tokens, typography, components | `docs/docs/frontend/design-system.md` |
| Agent behavior, language, GitNexus | `AGENTS.md` (custom block only, never the GitNexus block) |

## Rules that moved here from the archived rulebook

Source: `docs/archived/RULES.md` (archived, do not follow the rest of it).
- Ask before installing a package. Rule text: `AGENTS.md`.
- Never delete configuration files. Rule text: `AGENTS.md`.
- Database and C# naming: see [persistence](backend/02-persistence-and-migrations.md) (that file owns the rule).
