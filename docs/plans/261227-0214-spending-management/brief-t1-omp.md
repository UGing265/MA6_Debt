Use ck:cook to implement this task (plan is already approved, skip the approval gates).

# T1: backend
Implement the whole backend in `docs/plans/261227-0214-spending-management/plan.md` (Rules, Schema, API contract, Admin and presence rules). The contract is fixed because the frontend is built against it in parallel. If something in it cannot work, implement the closest option and report it.

Owned files: `backend/**` only (never appsettings files).

Order: 1) tests that pin the current numbers of the three stats handlers, 2) shared spending helper, 3) entities, configuration, migration, 4) groups, 5) wallet adjustment, 6) presence, activity, lock, admin.

Migration: `dotnet ef migrations add` only, using a dummy connection string from an environment variable. Never `database update`. Then `has-pending-model-changes` must be clean. Also write the idempotent SQL of just this migration to `docs/plans/261227-0214-spending-management/migration.sql`.

Acceptance:
- `dotnet build backend/MA6_Debt.sln` and `dotnet test backend/tests/Application.Tests` pass.
- Tests cover: numbers unchanged for old rows, adjustment excluded from spending, income and daily limit, group change keeps wallet and partner balances, another user's group, wallet or transaction is rejected, archived rules, UTC+7 month edges, locked user rejected at login, refresh and with a live token, admin JSON has no money fields, normal user is refused on admin endpoints, 30 day cleanup.
- OpenAPI attributes are correct on every new action.

Follow the repo AGENTS.md: read it and docs/systemmd/README.md plus the files for your area first, use GitNexus first for discovery, run impact analysis before editing symbols and report HIGH or CRITICAL risk. YAGNI, KISS, DRY. No new packages. Files under 200 lines where practical. Do NOT commit, push, stash, reset, checkout. Do NOT open or print .env* or appsettings* values. Do NOT connect to any database, do NOT start the API: it migrates the database in its config at startup. Another worker edits this same working tree: touch only the files you own. No em or en dashes in UI copy.
End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary, the commands you ran with exit codes, and open concerns.
