START TRANSACTION;
ALTER TABLE users DROP COLUMN debt_reminder_day;

ALTER TABLE users DROP COLUMN debt_reminder_enabled;

ALTER TABLE users DROP COLUMN debt_reminder_last_sent_on;

ALTER TABLE users DROP COLUMN debt_reminder_time;

ALTER TABLE users DROP COLUMN log_reminder_enabled;

ALTER TABLE users DROP COLUMN log_reminder_last_sent_on;

ALTER TABLE users DROP COLUMN log_reminder_time;

ALTER TABLE push_subscriptions DROP COLUMN language;

DELETE FROM "__EFMigrationsHistory"
WHERE migration_id = '20261215175508_AddReminderSettings';

COMMIT;

