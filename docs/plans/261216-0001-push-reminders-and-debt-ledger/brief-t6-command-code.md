# Brief T6: Reminder settings UI, plus one T5 fix

Use ck:cook to implement this task. If you do not have the `cook` skill, follow its workflow: plan, implement, compile, test, no mocks.

T5 is accepted. Same repo, same branch, same constraints as T5.

## Part A: T5 fix
In `historyKind.ts`, every mode 2 transaction is tagged "repay". That is wrong when the partner did not owe anything, for example when the user borrows cash. Tag mode 2 as "repay" only when the note has the repay marker. Without the marker return "other", so no kind tag is shown (the payer label "Họ đưa tiền cho mình" already explains it). It must never be "bill".

## Part B: reminder settings
Files you own: `frontend/src/features/push/`, `frontend/src/features/user/`, `frontend/src/lib/i18n.ts`, and `historyKind.ts` for Part A.

Backend contract, already written (read `UsersController.cs` and `PushController.cs`, do not edit):
- `GET /api/users/reminder-settings` returns `{ logReminderEnabled, logReminderTime: "HH:mm", debtReminderEnabled, debtReminderDay: 0-6 (0 = Sunday), debtReminderTime: "HH:mm" }`.
- `PUT /api/users/reminder-settings` takes the same five fields and returns 204.
- `POST /api/push/subscribe` accepts an optional `language`: "vi" or "en".

Requirements:
1. Inside the push card on `/profile`, add a section with two reminders, each with an on/off control:
   - Log reminder: a time. Text must say it is sent only when nothing was logged that day.
   - Debt reminder: a weekday and a time. Text must say it is sent only while there is an open balance.
2. Say that times are Vietnam time (UTC+7) and that a reminder can arrive a few minutes late.
3. Settings belong to the account, not the device. They stay editable when this device has no push, but then show a hint to enable notifications on a device.
4. Use native `<input type="time">` and `<select>` styled like the existing inputs. The on/off control needs a label, keyboard support and an accessible state. Touch targets at least 44px, no horizontal scroll at 375px.
5. One Save button for both reminders. It is disabled while loading, saving, unchanged, or when a time is empty. Show a toast for success and failure. On failure keep what the user typed.
6. Loading and load-failure states, with a retry. A load failure must not break the rest of the card.
7. On subscribe, send the current UI language. When the UI language changes and this device is already subscribed, send the subscription again with the new language, without asking for permission and without a toast. It must not loop or send twice for one change.
8. Put the new section in its own component and hook, so each file stays under 200 lines.
9. All copy in `i18n.ts`, Vietnamese and English, correct accents, no em or en dashes. Also replace the push card description that says it is for testing: it now serves real reminders.

## Acceptance
- `pnpm exec tsc --noEmit` exits 0, and eslint on changed files has no new error.
- The database columns do not exist yet, so the endpoint can fail in the running app. Do not work around that, do not add mock data, and do not log in or change data in the running app.
- Do not stop the dev server, do not run `pnpm build`, do not touch `backend/`, do not read `.env*`.
- No commit, push, stash, reset or checkout. No new dependency.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
