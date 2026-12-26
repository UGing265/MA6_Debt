# Spending groups, wallet adjustment, admin area

Branch: `feat/spending-management`. Approved by the user on 2026-12-27 after reviewing the UI demo in `demo/project/*.dc.html`. The demo is a reference (about 70%), not a pixel spec: **extend the existing screens and components**, keep the current design system. No commits by workers.

The user approved the changes to the ledger rules listed under "Rules", and the schema below. All schema changes only add tables and nullable or defaulted columns.

## Rules
- Spending = `Amount < 0`, minus transfer legs, minus balance adjustments. Income also excludes balance adjustments. One shared helper, used by `GetSpendingStats`, `GetDailySpendingLimit`, `GetMonthlyStats` and the new by-group stats. Write tests that pin today's numbers BEFORE changing the handlers. Numbers for existing data must not change. If a handler treats transfers differently today, keep its behaviour and report it.
- Wallet and partner balances never change when a group or the adjustment flag changes. So both may be edited in a locked month.
- Two levels: big group (name, color index 0 to 5, counts toward daily limit, archived) and group (name, icon key, big group, archived). Archive replaces delete. Any big group may be archived, also the last one.
- Default groups are created automatically for EVERY account, new and existing (confirmed by the user, 2026-12-27). Big groups: Sinh hoạt (color 0, counts toward the daily limit), Nhà ở (1), Phát sinh (2), Subscription (3); only Sinh hoạt counts toward the limit. Groups: Ăn uống bowl, Đi chợ cart, Xăng xe car | Tiền thuê home, Điện bolt, Nước drop, Internet wifi | Sửa chữa wrench, Quà tặng gift, Khám bệnh heart | ChatGPT chat, Claude chat, Xem phim play. Created once per user on first read, race-safe and idempotent: only when the user has no big group rows at all, so renamed or archived defaults never come back. The user can rename, archive and add more. Big groups the user creates count toward the limit unless turned off.
- Colors: 0 #B45309, 1 #1D4ED8, 2 #DB2777, 3 #008573, 4 #7C3AED, 5 #475569. Extra icon keys: cloud, tag.
- Daily limit counts spending whose big group counts toward the limit, plus ungrouped spending.
- NOT in scope: monthly payments, reminders for bills, auto deduction, yearly plans.

## Schema (one migration, `AddSpendingGroupsAndAdmin`)
- `spending_big_groups`: id, user_id, name, color, counts_toward_daily_limit, is_archived, sort_order, created_at. Unique (user_id, name).
- `spending_groups`: id, user_id, big_group_id, name, icon, is_archived, sort_order, created_at. Unique (user_id, name).
- `transactions`: `spending_group_id` nullable (FK, set null), `is_balance_adjustment` bool default false.
- `users`: `is_admin` bool default false, `locked_at` nullable, `last_seen_at` nullable, `last_seen_page` nullable, `last_seen_device` nullable.
- `activity_logs`: id, user_id, type, device, created_at. Index on created_at and (user_id, created_at). Kept 30 days, cleaned by the existing background service.

## API contract (camelCase JSON, enums as strings where noted)
- `GET /api/spendinggroups` -> `{ bigGroups: [{ id, name, color, countsTowardDailyLimit, isArchived, groups: [{ id, name, icon, isArchived }] }], suggestedGroupIds: [up to 4, active groups most used in the last 60 days, then default order], lastGroupId }`
- `POST /api/spendinggroups/big` `{ name, color, countsTowardDailyLimit }`; `PUT /api/spendinggroups/big/{id}` same plus `isArchived`
- `POST /api/spendinggroups` `{ name, icon, bigGroupId }`; `PUT /api/spendinggroups/{id}` same plus `isArchived`
- `POST /api/transactions/adjustment` and `POST /api/transactions/quick-deduct`: optional `spendingGroupId`, only stored on spending rows
- `PUT /api/transactions/{id}/spending-group` `{ spendingGroupId | null }`
- `PUT /api/transactions/{id}/balance-adjustment` `{ isBalanceAdjustment }`, rejected for rows with a partner and for transfers
- `POST /api/wallets/{id}/adjust-balance` `{ actualBalance }` -> `{ previousBalance, newBalance, difference }`. Server computes the difference. No row when the difference is 0.
- History and transaction detail DTOs gain `spendingGroupId, spendingGroupName, spendingGroupIcon, spendingGroupColor, isBalanceAdjustment`
- Spending by group, placed next to the existing spending stats endpoint: `?month=YYYY-MM` -> `{ total, adjustmentTotal, ungroupedTotal, bigGroups: [{ id, name, color, total, groups: [{ id, name, icon, total }] }] }`. Months are UTC+7.
- `POST /api/presence` `{ page }`, page is one of `home, quick, history, wallets, partners, transfers, profile, help, other`. Sent every 60 s while the tab is visible and on page change.
- `GET /api/admin/users?search=&status=` -> `{ counts: { all, online, today, idle, signedOut, locked }, users: [{ id, name, email, status, page, device, lastSeenAt, createdAt }] }`. status: `online | today | idle | signedOut | locked`
- `GET /api/admin/activity?search=&type=&userId=&before=&take=` -> `{ items: [{ id, userId, userName, type, page, device, createdAt }], hasMore }`. type: `login, logout, write, view, locked, unlocked`
- `POST /api/admin/users/{id}/lock`, `POST /api/admin/users/{id}/unlock`
- Login, refresh and current-user responses gain `isAdmin`

## Admin and presence rules
- online: seen in the last 2 minutes and not locked. today: seen today (UTC+7). idle: still has a usable refresh token but not seen today. signedOut: no usable refresh token. locked wins over all.
- Search ignores case and Vietnamese accents.
- Admin responses never contain balances, amounts, notes, wallet names or partner names. A test asserts this on the serialized JSON.
- One middleware or filter after authentication: rejects locked users with 401 even when the access token is still valid, and updates last seen at most once per minute. Keep it to one cheap query per request.
- Lock revokes all refresh tokens, blocks login (clear message, only after the password was correct) and refresh, stops push reminders. An admin account cannot be locked. Lock and unlock are logged.
- Activity rows hold the type only. A `view` row is written on page change, not on every heartbeat.
- Admin endpoints need a policy that checks `is_admin` in the database. Normal users get 403. Admin accounts get 403 on the money endpoints.
- The admin account is separate. In Development, seed a second local account next to `DevelopmentTestAccount`. Elsewhere, config key `Admin:Username` marks that existing user at startup, only if it owns no wallets. Never put a real value in the repo.

## Tasks
| # | Worker | What | Owns |
|---|---|---|---|
| T1 | omp | All backend: helper, schema, migration, endpoints, presence, admin, tests | `backend/**` |
| T2 | command-code | Admin web area from the contract, presence heartbeat hook | `frontend/src/app/admin/**`, `frontend/src/features/admin/**`, `frontend/src/features/presence/**`, `i18n.ts` (new `admin` block only), auth redirect for `isAdmin` |
| T3 | omp, after T1 and T2 | Groups and wallet adjustment on web and mobile | remaining `frontend/**` |
| T4 | command-code, after T3 | `docs/systemmd/**` catalogs, ledger rules, flows, counts, CHANGELOG | docs only |

The orchestrator verifies every task, runs the app on an isolated test database, then opens the tunnel. The user's own database is not touched.
