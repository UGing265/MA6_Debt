# Brief T4b: Migration preview, outside the repo

T4a is accepted. Write the two EF migrations, but only in a copy outside the repo. The user reviews them before anything enters the project or touches a database.

## SAFETY
- `Program.cs` applies migrations on startup and the user has `dotnet watch` running on the repo. Do NOT create or edit anything under `backend/` in the repo.
- Copy `backend/src` (without `bin` and `obj`) to a new empty folder in your temp directory and work only there. Do not copy `appsettings*.json` or `.env*`; do not read them.
- For every `dotnet ef` command, set these dummy variables in the same command: `ConnectionStrings__DefaultConnection="Host=127.0.0.1;Port=1;Database=none;Username=none;Password=none"`, plus dummy values for any other setting the startup needs.
- Never run `dotnet ef database update`, never start the API, never connect to a database. Allowed: `migrations add`, `migrations script`, `migrations has-pending-model-changes`.

## Migrations
1. `AddReminderSettings`: only the new `Users` columns and `PushSubscriptions.Language` from T4a. If EF generates any other change, stop and report it as NEEDS_CONTEXT.
2. `ConvertPartnerRepaymentsToPayerMode2`: data only, no schema change. Up: set `PayerMode` to 2 on `Transactions` where `PayerMode` = 1 and `Amount` > 0. It must change no other column and have no effect when run twice. Down: leave the data as it is, with a comment saying why (converted rows cannot be told apart from new mode 2 rows).

## Output, the only files you may write in the repo
In `docs/plans/261216-0001-push-reminders-and-debt-ledger/migration-preview/`:
- `up.sql`: the script from the current last migration `20260807023217_AddPushSubscriptions` to the new last one.
- `down.sql`: the script back.
- the new migration files, their designer files and the updated snapshot, each with `.txt` added to the name.

## Checks
- `has-pending-model-changes` reports none in the copy after both migrations. The copy builds.
- `git status --short backend` is the same before and after.
- No commit, push, stash, reset or checkout. Do not touch `frontend/`.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary and the path of the copy.
