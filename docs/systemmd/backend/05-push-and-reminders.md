# Push and Reminders

Web Push to installed browsers, plus a daily log reminder and a weekly debt reminder. Frontend side: [PWA and service worker](../frontend/05-pwa-and-service-worker.md).

## Private payloads

- A payload contains only `type`, `group`, `tag`, `url`, `title` and `body`. It never contains a partner name, an amount, a note, a wallet name or any user data. A lock screen shows it to anyone. Source: `backend/src/Application/Features/Reminders/ReminderTexts.cs`.
- `type`, `group` and `tag` are distinct for each kind of notification (`reminder.log` and `reminder.debt`, groups `reminder-log` and `reminder-debt`), so two notifications never replace each other.
- `url` is an app route that exists in the frontend (`/quick-deduct`, `/partners`). Check it against `frontend/src/app` before adding one.
- Logs name only the user id, subscription id, error type and HTTP status. Never the endpoint, keys, payload or exception text from the push service. Source: `Application/Common/Push/PushNotificationService.cs`.

## Sending

- One method sends to every subscription of one user: `IPushNotificationService.SendToUserAsync`. All callers use it, including the test push. Source: `Application/Common/Interfaces/IPushNotificationService.cs`.
- One bad device never blocks the others. HTTP 404 or 410 means the subscription is dead and it is deleted. Any other failure keeps the subscription and logs a warning.
- A timeout is a normal failure. Only real cancellation of the caller's token stops the loop and propagates.
- The method returns the count of successful sends. The test push throws a business error (400) when the count is 0.
- If VAPID keys are not configured, `IsConfigured` is false and nothing is sent. The API still starts.
- The WebPush client is injected (`IWebPushClient`) so tests fake only that. Source: `backend/tests/Application.Tests/FakePushClient.cs`.

## Language per device

- Each subscription stores its own `Language` (`vi` or `en`, default `vi`). The frontend sends it on subscribe. Source: `Application/Features/Push/Subscribe/`, `Domain/Entities/PushSubscription.cs`.
- A user with two devices in two languages gets each reminder in each device's language: the overload `SendToUserAsync(userId, Func<string, string> payloadForLanguage, ...)` builds one payload per language.
- Reminder text is in `ReminderTexts` for both languages and has no em or en dashes.

## One send per day

- Two reminders: log reminder (no transaction today yet) and weekly debt reminder (a chosen weekday and time). Settings are `User.LogReminder*` and `User.DebtReminder*`, edited through `GET` and `PUT /api/users/reminder-settings`. Source: `Application/Features/Reminders/ReminderService.cs`, `API/Controllers/UsersController.cs`.
- The loop in `API/BackgroundServices/ReminderBackgroundService.cs` wakes every 5 minutes. All decisions are in `ReminderService.RunAsync`, which uses the injected `TimeProvider` and a fixed UTC+7 offset. After each run the loop calls `ActivityLogCleanup.DeleteOldAsync`, which deletes `activity_logs` rows older than 30 days (`ActivityLogging.KeepDays`).
- `ReminderService.RunAsync` loads only users with `LockedAt == null`. A locked account gets no reminders. Unlocking it allows reminders on the next due day. Source: `ReminderService.cs`, `ActivityLogCleanup.cs`.
- A reminder is sent once per user per local day. The day is claimed first: `LastSentOn` is a concurrency token, so if another API instance claimed first the save throws `DbUpdateConcurrencyException` and this instance sends nothing. A user without any subscription is not claimed. Because the claim comes first, a failed send is not repeated that day, and a new time saved after the send applies from the next due day.
- One failing user never blocks the next: failures are logged by user id and error type. Cancellation propagates.
- Never send in a loop faster than the interval above, and never retry a failed send in the same run.

## Tests

Source: `backend/tests/Application.Tests/PushNotificationServiceTests.cs`, `ReminderTests.cs`. Keep tests for: dead device between live ones (404 and 410), a 500 keeps the subscription, timeout keeps it, no subscriptions, another user untouched, one send per day with two instances, midnight UTC+7, and per-device language.

## Known gaps

- `SubscribePushValidator` and `UnsubscribePushValidator` are never called because `SubscribePushCommand` and `UnsubscribePushCommand` implement plain `IRequest`. See [03-api-and-errors](03-api-and-errors.md).
