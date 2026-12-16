# Brief T4a: Reminder backend, without migration files

Use ck:cook to implement this task. If you do not have the `cook` skill, follow its workflow: plan, implement, compile, test.

Work context: D:/AShiroru/ProgramCode/Project/Personal/MA6_Debt (current branch, do not create a worktree or switch branch). T2 and T3 are accepted.

## SAFETY: do not create any migration
`Program.cs` applies pending migrations on startup in Development, and the user has `dotnet watch` running on this repo. A migration file in the project could change their database before they approve it. So in this task:
- Do NOT run any `dotnet ef` command. Do NOT create or edit anything under `backend/src/Persistence/Migrations/`.
- Do NOT start the API, connect to a database, or stop any running process.
- Change entities and the EF model only. Migrations are a separate step after the user approves.

## Goal
Two opt-in push reminders, with a settings API and a background job.

## Files you own
- `backend/src/Domain/Entities/User.cs`, `PushSubscription.cs`
- `backend/src/Persistence/Data/` (model configuration only)
- `backend/src/Application/Features/Users/`, `backend/src/Application/Features/Push/`, a new `backend/src/Application/Features/Reminders/` if useful
- `backend/src/Application/Common/Push/`, `IPushNotificationService.cs`, `backend/src/Application/DependencyInjection.cs`
- `backend/src/API/Controllers/UsersController.cs`, `PushController.cs`, related files in `backend/src/API/Contracts/`
- `backend/src/API/Program.cs` (only to register the job; it has uncommitted user changes that must stay)
- one new background service in `backend/src/API/`
- `backend/tests/Application.Tests/`

## Read first
- `AGENTS.md`, `docs/docs/backend/design-system.md`, section T4 and the business rules of `docs/plans/261216-0001-push-reminders-and-debt-ledger/plan.md`
- existing `Features/Users/UpdateDailySpendingLimit` as the pattern for settings

## Data
- `User`: `LogReminderEnabled` (default false), `LogReminderTime` (default 21:00), `LogReminderLastSentOn` (nullable date), `DebtReminderEnabled` (default false), `DebtReminderDay` (default Sunday), `DebtReminderTime` (default 09:00), `DebtReminderLastSentOn` (nullable date). Configure database defaults so existing users get these values.
- `PushSubscription`: `Language`, `vi` or `en`, default `vi`.

## Requirements
1. GET and PUT endpoints for the current user's reminder settings. Validate input. Never return or accept the LastSentOn values.
2. Subscribe accepts an optional `language`. Missing means: keep the stored value, or `vi` for a new subscription. Reject other values.
3. The job checks every 5 minutes. All dates and times use fixed UTC+7, not the server's time zone. Use `TimeProvider` so tests control the clock.
4. Log reminder: enabled, local time is at or after the chosen time, not sent today, and the user created no transaction today (by `CreatedAt` in the UTC+7 day).
5. Debt reminder: enabled, today is the chosen weekday, time reached, not sent today, and at least one active partner has a balance other than 0.
6. At most one send per reminder per day, also after a restart and when two API instances run at once. Two instances really do run today. Save the claim before sending and make a losing instance skip quietly.
7. No subscription, or VAPID keys missing: do not claim the day, so the reminder can still go out later that day.
8. A failure for one user must not stop the others or kill the job. Cancellation on shutdown still works. Changing a setting must not cause a second send on the same day.
9. Each device gets text in its own language. Reuse the existing send loop and its dead device cleanup; no copy of it.
10. Text never contains partner names or amounts. No em or en dashes. Vietnamese with correct accents. Use a distinct `type`, `group` and `tag` per reminder. `url` must be a route that exists in `frontend/src/app` (read only).
11. Put the decision logic in the Application layer so it can be tested. The hosted service only loops.

## Tests
- For both reminders: due, not yet due, wrong day (debt), already sent today, disabled, sent again on the next valid day.
- Log: a transaction today stops it; one from yesterday does not; a boundary around midnight UTC+7.
- Debt: all balances 0; only deleted partners have a balance; a negative balance counts.
- No subscription does not claim the day. One failing user does not block the next. A lost claim does not send.
- Each device gets its language. The payload has no partner name or amount.
- Settings are scoped to the current user, and bad values are rejected.

## Acceptance criteria
- `dotnet test backend/tests/Application.Tests` exits 0 with all earlier tests.
- The API compiles. Never build into `backend/src/API/bin`: use `dotnet build backend/src/API/API.csproj -o <a folder in your temp directory>`.
- `git status` shows nothing new under `Persistence/Migrations/`.

## Constraints
- YAGNI, KISS, DRY. No scheduler library. Code and comments in English.
- Run GitNexus `impact` before editing a symbol, and report HIGH or CRITICAL risk.
- Another worker is editing `frontend/`. Do not touch it.
- Never revert, stash or discard existing uncommitted changes. No commit, push, `git stash`, `git reset` or `git checkout`. Do not read or print `appsettings*.json`, `.env*` files or secrets.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
