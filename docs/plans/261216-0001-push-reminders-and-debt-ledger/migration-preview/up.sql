START TRANSACTION;
ALTER TABLE users ADD debt_reminder_day integer NOT NULL DEFAULT 0;

ALTER TABLE users ADD debt_reminder_enabled boolean NOT NULL DEFAULT FALSE;

ALTER TABLE users ADD debt_reminder_last_sent_on date;

ALTER TABLE users ADD debt_reminder_time time without time zone NOT NULL DEFAULT TIME '09:00:00';

ALTER TABLE users ADD log_reminder_enabled boolean NOT NULL DEFAULT FALSE;

ALTER TABLE users ADD log_reminder_last_sent_on date;

ALTER TABLE users ADD log_reminder_time time without time zone NOT NULL DEFAULT TIME '21:00:00';

ALTER TABLE push_subscriptions ADD language character varying(2) NOT NULL DEFAULT 'vi';

INSERT INTO "__EFMigrationsHistory" (migration_id, product_version)
VALUES ('20261215175508_AddReminderSettings', '9.0.12');

COMMIT;

