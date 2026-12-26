Use ck:cook to implement this task (plan is already approved, skip the approval gates).

# T2: admin web area and presence heartbeat
Read `docs/plans/261227-0214-spending-management/plan.md` (API contract, Admin and presence rules). Visual reference: `demo/project/AdminUsers.dc.html` in that folder. Reuse the existing UI components, tokens, API client, data fetching and i18n patterns of `frontend/src`. The backend is being built in parallel, so code against the contract; do not mock data.

Owned files: `frontend/src/app/admin/**`, `frontend/src/features/admin/**`, `frontend/src/features/presence/**`, a new `admin` block in `frontend/src/lib/i18n.ts` (vi and en), and the smallest edit needed in the login redirect, the dashboard layout and auth types.

Build:
1. `/admin` (accounts) and `/admin/activity` (log), with their own layout: dark top bar, two side menu items, sign out. No link to it anywhere in the user app. Works on a phone width too.
2. Accounts: search box plus ONE dropdown button for the status filter with counts. Rows show avatar initial, name, email, status, current page, device, last seen. Online people come first. Online shows a green dot with a soft pulse (off with reduced motion) and what they are looking at, for example "Đang xem Ví". Others show "3 giờ trước" or "4 ngày chưa online". Refresh every 15 seconds without flicker, only while the tab is visible.
3. A row expands: created date, last seen, device, "Xem nhật ký" (opens the log for that person), "Khóa" or "Mở khóa". Lock asks once: "Khóa {name}? Bị đăng xuất ngay và không vào lại được. Dữ liệu vẫn còn."
4. Log: search, ONE dropdown for the type, grouped by day in UTC+7, "Xem thêm" button.
5. Search waits about 300 ms after typing. Loading, empty and error states exist.
6. Sign-in with `isAdmin` goes to `/admin`. A normal user opening `/admin` is sent to the home page, an admin opening user pages is sent to `/admin`.
7. Presence hook: `POST /api/presence` on page change and every 60 seconds while visible. Mounted once in the user layout. Failures stay silent.

Acceptance: `pnpm lint` has no new errors and `pnpm build` passes in `frontend/`. All copy exists in vi and en.

Follow the repo AGENTS.md: read it and docs/systemmd/README.md plus the files for your area first, use GitNexus first for discovery, run impact analysis before editing symbols and report HIGH or CRITICAL risk. YAGNI, KISS, DRY. No new packages. Files under 200 lines where practical. Do NOT commit, push, stash, reset, checkout. Do NOT open or print .env* or appsettings* values. Do NOT connect to any database, do NOT start the API: it migrates the database in its config at startup. Another worker edits this same working tree: touch only the files you own. No em or en dashes in UI copy.
End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary, the commands you ran with exit codes, and open concerns.
