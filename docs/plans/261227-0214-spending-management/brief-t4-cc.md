# T4: documentation
Read `AGENTS.md`, `docs/systemmd/README.md`, `docs/systemmd/governance.md`, and `plan.md` in this folder. Describe the code as it is on this branch (`git status`, `git diff`, new files), not the plan. Check every path, symbol, route and column you name against the code. Documents only, no code. English, short sentences, no em or en dashes, no secrets, emails, tunnel hosts or passwords.

Owned files: `docs/systemmd/**`, `CHANGELOG.md`. Never touch `docs/done/` or `docs/plans/plan/`.

1. `backend/04-ledger-rules.md`: spending and income definition with the shared `SpendingRules`, wallet adjustments, the daily limit rule with big groups and ungrouped spending, group and flag changes allowed in locked months. Fix lines that are no longer true.
2. `backend/06-api-catalog.md`: new controllers and actions, changed bodies, the Member and Admin policies, new counts. Fix the sentences at the top that are no longer true.
3. `backend/07-data-model.md`: 3 new tables, new columns, relations, delete behaviour, the migration.
4. `backend/01`, `03`, `05`, `08`: only what changed (ActiveUserMiddleware, locked accounts, 403, activity log and its 30 day cleanup, presence, reminders skip locked users). Record this known gap: `ValidationBehavior` does not run for commands that implement plain `IRequest`, so the validators of ChangePassword, UpdateProfile, UpdateReminderSettings, Subscribe and Unsubscribe are never called.
5. `frontend/06-page-and-feature-catalog.md`, `frontend/02`, `frontend/04`: admin pages, the `spending-groups`, `admin` and `presence` features, history tabs, wallet adjustment.
6. `flows.md`: log spending with a group, adjust a wallet, presence heartbeat and admin polling, lock an account.
7. `README.md` of systemmd: recount with the commands in that file. `CHANGELOG.md`: one entry in the existing style.
Check with a script that all relative links resolve and that named files exist. End with the Status line, the checks you ran, and concerns.
