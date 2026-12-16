# Brief T9 (backend docs): inventory, layers, coding rules, flows

Use the `cook` workflow. Documentation only, no source changes. The T7 result has rules but no inventory. The user wants a reader to understand the whole system from `docs/systemmd/` alone.

Work context: repo root. Another worker owns `docs/systemmd/frontend/` at the same time. Do not touch it.

## Files you own
- `docs/systemmd/README.md`
- `docs/systemmd/governance.md`
- `docs/systemmd/backend/**`
- new `docs/systemmd/flows.md`

## What to write

1. **`backend/06-api-catalog.md` (new).** Every HTTP endpoint, grouped by controller and business function. Columns: method, full path, purpose, auth (anonymous or signed in), Application command or query, request body or query parameters, success status. Include a per-controller count and a total. Counted from the attributes on 2026-12-16: Auth 6, DebtPartners 5, Push 4, Transactions 9, Transfers 3, Users 9, Wallets 5, total 41. Recount yourself; if you differ, explain it.
2. **`backend/07-data-model.md` (new).** All 8 entities: table name, key columns and meaning, relations, delete behaviour, indexes and constraints that matter, concurrency tokens. One Mermaid ER diagram. List the migrations in order.
3. **`backend/01-architecture-layers.md` (extend).** Real folder tree for API, Application, Domain, Persistence and tests. For each layer: responsibility, what belongs there, what must never be there, allowed references (check the `.csproj` files). Startup and middleware order from `Program.cs`. How one request travels through the layers, with real class names. Table of Application features with their use cases and counts.
4. **`backend/08-coding-rules.md` (new).** Concrete rules followed by the current code: naming, file placement, command/query/handler/validator/DTO pattern, async and cancellation, money as `decimal`, UTC storage against UTC+7 rules, user scoping, errors, logging without private data, tests. One short real example. Where the code breaks a rule, say so under Known gaps. Link to a rule that already exists elsewhere instead of repeating it.
5. **`flows.md` (new).** End to end flows, web page to database. Each one: short numbered steps with real file or symbol names, and a Mermaid sequence diagram where it helps. Cover: login and token refresh, forgot/reset password, quick entry with both payer modes, update and delete of a transaction, partner repayment, wallet transfer, cash adjustment, monthly and spending statistics with the daily limit, push subscribe and test, log and debt reminders. Read the frontend code for the first steps.
6. **`README.md`.** "System at a glance" section with the counts, links to every new file including `frontend/06-page-and-feature-catalog.md` and `frontend/07-coding-rules.md` (written by the other worker), and the exact command used to recount endpoints.
7. **`governance.md`.** Adding, changing or removing an endpoint, entity, page or flow must update the matching catalog in the same change.

## Rules
- Every statement comes from the current code, not from older docs or from guesses. Open the code for each endpoint.
- The ledger has exactly two payer modes. Keep `04-ledger-rules.md` as the only source for balance math.
- English, plain sentences, no em or en dashes. Each file under 300 lines.
- No secrets, connection strings, real accounts or user data. Do not read `.env*` or `appsettings.Development.json`.
- No commit, push, stash, reset or checkout. Do not stop running programs. Do not run the API or any migration.

## Acceptance
- Every `[Http*]` attribute in `backend/src/API/Controllers` has exactly one row in the catalog.
- Every entity and every Application use case folder is listed.
- Every relative link, path and symbol exists (frontend 06 and 07 may appear while you work).

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
