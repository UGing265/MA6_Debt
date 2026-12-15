# MA6 Debt System Rules

Entry point for every agent and developer. Read this file, then the files for the area you touch. Short rules, each with its source file. When code and a rule disagree, the file says so under "Known gaps" instead of hiding it.

## Map

```text
docs/systemmd/
  README.md                         this file: index and golden rules
  governance.md                     new feature steps, definition of done, where to update a standard
  backend/
    01-architecture-layers.md       API, Application, Domain, Persistence, dependency direction
    02-persistence-and-migrations.md  EF Core, naming, migrations, safe data changes
    03-api-and-errors.md            routes, controllers, validation, error shape, user scope, origins
    04-ledger-rules.md              payer modes, wallets, partner balance, spending, month lock
    05-push-and-reminders.md        private payloads, dead subscriptions, one send per day
  frontend/
    01-architecture-and-folders.md
    02-layout-and-navigation.md
    03-design-system.md             summary, links to the canonical file below
    04-data-fetching-and-state.md
    05-pwa-and-service-worker.md
```

Canonical files kept outside this folder:
- Backend rulebook: [`docs/docs/backend/design-system.md`](../docs/backend/design-system.md)
- Frontend design tokens, typography, components: [`docs/docs/frontend/design-system.md`](../docs/frontend/design-system.md)
- Agent rules, GitNexus and language rules: [`AGENTS.md`](../../AGENTS.md)

## Golden rules

- Use GitNexus first for code discovery, and run impact analysis before editing a symbol. Source: `AGENTS.md`.
- One home per rule. If a rule already lives in a file above, link to it, never copy it.
- Controllers stay thin. Money and debt math live in one place: `TransactionLedger`. Source: `backend/src/Application/Features/Transactions/TransactionLedger.cs`.
- Every user-owned query is scoped to the authenticated user. Source: `backend/src/API/Controllers/WalletsController.cs` (`GetCurrentUserId`).
- Money is `decimal`, never floating point. Source: `backend/src/Domain/Entities/Transaction.cs`.
- Never invent ledger concepts or extra choices in the UI to be "more exact". Wallets are deliberately approximate. See [04-ledger-rules](backend/04-ledger-rules.md).
- UI is for people: no raw IDs, hashes or technical strings. Show a clear fallback when data is missing.
- UI copy ships in Vietnamese and English through `frontend/src/lib/i18n.ts`. Code, identifiers and comments are English. Rule text: `AGENTS.md`, section "Language and UI copy".
- Push payloads and logs never carry partner names, amounts, endpoints, keys or tokens. See [05-push-and-reminders](backend/05-push-and-reminders.md).
- Never put secrets in docs, tests, logs or examples. Never read or copy `.env*` contents into docs.
- Database changes with existing data: backup first, show the SQL, get approval. See [02-persistence-and-migrations](backend/02-persistence-and-migrations.md).
- Build and test before claiming completion. See [governance](governance.md).

## Keeping this folder lean

- Rules and conventions only: no feature logs, plans, test results or copied route and schema lists.
- Plans and reports go in `docs/plans/<timestamp>-<name>/`. `docs/done/` and `docs/plan/` are history, never edit them.
- When a shared standard changes, update the owning file in the same change.
