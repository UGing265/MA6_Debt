# Brief T2: Reliable push sending and the first backend test project

Use ck:cook to implement this task. If you do not have the `cook` skill, follow its workflow: plan, implement, compile, test.

Work context: D:/AShiroru/ProgramCode/Project/Personal/MA6_Debt (current branch, do not create a worktree or switch branch).

This is an implementation task. The read-only rule from the earlier smoke tests no longer applies.

## Goal
One dead device must not stop push delivery to the user's other devices. Add a general send method that later reminder jobs can reuse. Create the backend test project, since the repo has none.

## Files you own (modify or create only these)
- `backend/src/Application/Common/Push/`
- `backend/src/Application/Common/Interfaces/IPushNotificationService.cs`
- `backend/src/Application/DependencyInjection.cs` (only to register the push client)
- `backend/tests/Application.Tests/` (new, xUnit)
- `backend/MA6_Debt.sln` (only to add the test project)

## Read first
- `AGENTS.md`, `docs/docs/backend/design-system.md`
- `backend/src/Application/Features/Push/`
- section T2 of `docs/plans/261216-0001-push-reminders-and-debt-ledger/plan.md`

## Requirements
1. Add a general method that sends a given notification payload to every subscription of one user. `SendTestNotificationAsync` must reuse it and keep its current payload.
2. A failure for one subscription must not stop the others.
3. HTTP 404 or 410 from the push service: delete that subscription from the database. Other failures: keep the subscription and log a warning. Never log the endpoint, keys or payload.
4. Return how many sends succeeded. The test endpoint must still report an error when there is no subscription, or when every send failed. A success toast for a failed send is not acceptable.
5. A cancelled request must still propagate as cancellation.
6. Make the WebPush client replaceable in tests. The WebPush package already has `IWebPushClient`; prefer it over a new abstraction.

## Tests
- All devices succeed.
- A dead device (410, and 404) sits between two working devices: both others receive the push, and the dead one is removed.
- A temporary failure (500): the subscription is kept and the others still receive it.
- Every send fails, and no subscription exists.
- Another user's subscriptions are never used or removed.
- A fake push client is fine here, because tests must not call Apple or Google. Do not fake the logic under test.

## Acceptance criteria
- `dotnet test backend/tests/Application.Tests` exits 0.
- The API compiles. A running `API.exe` locks `backend/src/API/bin`, so do not stop it: build with `dotnet build backend/src/API/API.csproj -o <a folder in your temp directory>`.

## Constraints
- YAGNI, KISS, DRY. No schema change, no migration, no reminder logic yet.
- Code and comments in English.
- Run GitNexus `impact` before editing a symbol, as `AGENTS.md` requires.
- Another worker is editing `frontend/` at the same time. Do not touch `frontend/`.
- The working tree already has uncommitted changes from the user. Build on them and never revert, stash or discard them.
- No commit, no push, no `git stash`, `git reset` or `git checkout`. Do not read or print `appsettings*.json`, `.env*` files or secrets. Tests must use generated or dummy VAPID values.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
