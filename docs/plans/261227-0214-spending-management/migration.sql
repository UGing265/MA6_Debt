START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE users ADD is_admin boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE users ADD last_seen_at timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE users ADD last_seen_device character varying(20);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE users ADD last_seen_page character varying(20);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE users ADD locked_at timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE transactions ADD is_balance_adjustment boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE transactions ADD spending_group_id uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE TABLE activity_logs (
        id uuid NOT NULL,
        user_id uuid NOT NULL,
        type character varying(20) NOT NULL,
        device character varying(20),
        page character varying(20),
        created_at timestamp with time zone NOT NULL,
        CONSTRAINT pk_activity_logs PRIMARY KEY (id),
        CONSTRAINT fk_activity_logs_users_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE TABLE spending_big_groups (
        id uuid NOT NULL,
        user_id uuid NOT NULL,
        name character varying(40) NOT NULL,
        color integer NOT NULL,
        counts_toward_daily_limit boolean NOT NULL,
        is_archived boolean NOT NULL,
        sort_order integer NOT NULL,
        created_at timestamp with time zone NOT NULL,
        CONSTRAINT pk_spending_big_groups PRIMARY KEY (id),
        CONSTRAINT fk_spending_big_groups_users_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE TABLE spending_groups (
        id uuid NOT NULL,
        user_id uuid NOT NULL,
        big_group_id uuid NOT NULL,
        name character varying(40) NOT NULL,
        icon character varying(20) NOT NULL,
        is_archived boolean NOT NULL,
        sort_order integer NOT NULL,
        created_at timestamp with time zone NOT NULL,
        CONSTRAINT pk_spending_groups PRIMARY KEY (id),
        CONSTRAINT fk_spending_groups_spending_big_groups_big_group_id FOREIGN KEY (big_group_id) REFERENCES spending_big_groups (id) ON DELETE CASCADE,
        CONSTRAINT fk_spending_groups_users_user_id FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE INDEX ix_transactions_spending_group_id ON transactions (spending_group_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE INDEX ix_activity_logs_created_at ON activity_logs (created_at);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE INDEX ix_activity_logs_user_id_created_at ON activity_logs (user_id, created_at);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE UNIQUE INDEX ix_spending_big_groups_user_id_name ON spending_big_groups (user_id, name);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE INDEX ix_spending_groups_big_group_id ON spending_groups (big_group_id);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    CREATE UNIQUE INDEX ix_spending_groups_user_id_name ON spending_groups (user_id, name);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    ALTER TABLE transactions ADD CONSTRAINT fk_transactions_spending_groups_spending_group_id FOREIGN KEY (spending_group_id) REFERENCES spending_groups (id) ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "migration_id" = '20261226203753_AddSpendingGroupsAndAdmin') THEN
    INSERT INTO "__EFMigrationsHistory" (migration_id, product_version)
    VALUES ('20261226203753_AddSpendingGroupsAndAdmin', '9.0.12');
    END IF;
END $EF$;
COMMIT;

