# MA6 Debt System Rules

Entry point for every agent and developer. Read this file, then the files for the area you touch. Short rules, each with its source file. When code and a rule disagree, the file says so under "Known gaps" instead of hiding it.

## System at a glance

MA6 Debt tracks personal spending and the money partners owe each other. A Next.js web app (installable as a PWA) talks to an ASP.NET Core API backed by PostgreSQL.

| Item | Count | Where |
|---|---|---|
| HTTP endpoints | 55 in 10 controllers | [06-api-catalog](backend/06-api-catalog.md) |
| Application use cases (MediatR) | 55, one per endpoint | [01-architecture-layers](backend/01-architecture-layers.md) |
| Domain entities / tables | 11 | [07-data-model](backend/07-data-model.md) |
| EF migrations | 12 | [07-data-model](backend/07-data-model.md) |
| Payer modes | 2 (`ToiTra`, `PartnerTra`) | [04-ledger-rules](backend/04-ledger-rules.md) |
| Frontend pages (`page.tsx`) | 22 | [06-page-and-feature-catalog](frontend/06-page-and-feature-catalog.md) |
| End-to-end flows | 15 | [flows](flows.md) |

Recount endpoints with this exact command from the repo root:

```bash
grep -rhoE "\[Http(Get|Post|Put|Delete|Patch)" backend/src/API/Controllers | wc -l
```

Recount entities: `ls backend/src/Domain/Entities/*.cs | grep -v ActivityType.cs | wc -l`. Recount pages: `find frontend/src/app -name page.tsx | wc -l`. Recount migrations: `ls backend/src/Persistence/Migrations | grep -v Designer | grep -v Snapshot | wc -l`.

## Map

```text
docs/systemmd/
  README.md                          this file: index, counts, golden rules
  governance.md                      new feature steps, definition of done, catalog upkeep
  flows.md                           end-to-end flows from page to database
  backend/
    01-architecture-layers.md        folder tree, layers, startup order, request path, features
    02-persistence-and-migrations.md EF Core, naming, migrations, safe data changes
    03-api-and-errors.md             routes, validation, error shape, user scope, origins
    04-ledger-rules.md               payer modes, balances, spending, month lock (only home of balance math)
    05-push-and-reminders.md         private payloads, dead subscriptions, one send per day
    06-api-catalog.md                every endpoint with its use case
    07-data-model.md                 entities, relations, ER diagram, migrations
    08-coding-rules.md               naming, use-case pattern, async, logging, tests
  frontend/
    01-architecture-and-folders.md
    02-layout-and-navigation.md
    03-design-system.md              summary, links to the canonical file below
    04-data-fetching-and-state.md
    05-pwa-and-service-worker.md
    06-page-and-feature-catalog.md   every page and feature module
    07-coding-rules.md
```

Canonical files kept outside this folder:
- Backend rulebook: [`docs/docs/backend/design-system.md`](../docs/backend/design-system.md)
- Frontend design tokens, typography, components: [`docs/docs/frontend/design-system.md`](../docs/frontend/design-system.md)
- Agent rules, GitNexus and language rules: [`AGENTS.md`](../../AGENTS.md)

## Golden rules

- Use GitNexus first for code discovery, and run impact analysis before editing a symbol. Source: `AGENTS.md`.
- One home per rule. If a rule already lives in a file above, link to it, never copy it.
- Controllers stay thin. Money and debt math live in one place: `TransactionLedger`. Spending and income classification live in `SpendingRules`. Source: `backend/src/Application/Features/Transactions/TransactionLedger.cs`, `backend/src/Application/Features/Transactions/SpendingRules.cs`.
- Every user-owned query is scoped to the authenticated user. Admin queries are the exception: they check `is_admin` through `AdminAccess` and return no money fields. Source: `backend/src/API/Controllers/WalletsController.cs` (`GetCurrentUserId`), `backend/src/Application/Features/Admin/AdminAccess.cs`.
- Money is `decimal`, never floating point. Source: `backend/src/Domain/Entities/Transaction.cs`.
- Never invent ledger concepts or extra choices in the UI to be "more exact". Wallets are deliberately approximate. See [04-ledger-rules](backend/04-ledger-rules.md).
- UI is for people: no raw IDs, hashes or technical strings. Show a clear fallback when data is missing.
- UI copy ships in Vietnamese and English through `frontend/src/lib/i18n.ts`. Code, identifiers and comments are English. Rule text: `AGENTS.md`, section "Language and UI copy".
- Push payloads and logs never carry partner names, amounts, endpoints, keys or tokens. See [05-push-and-reminders](backend/05-push-and-reminders.md).
- Never put secrets in docs, tests, logs or examples. Never read or copy `.env*` contents into docs.
- Database changes with existing data: backup first, show the SQL, get approval. See [02-persistence-and-migrations](backend/02-persistence-and-migrations.md).
- An endpoint, entity, page or flow changes together with its catalog. See [governance](governance.md).
- Build and test before claiming completion. See [governance](governance.md).

## Keeping this folder lean

- Rules, conventions and inventories only: no feature logs, plans or test results.
- Plans and reports go in `docs/plans/<timestamp>-<name>/`. `docs/plans/plan/`, `docs/done/` and `docs/archived/` are history, never edit them.
- When a shared standard changes, update the owning file in the same change.
