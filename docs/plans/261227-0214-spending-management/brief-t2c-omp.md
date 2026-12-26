# T2c: make the admin area look like the rest of the app

The owner rejected the admin UI: it has its own fonts, a dark header bar and its own menu style. It must look like the same product as `/history` and `/wallets`. Reuse the shared pieces, do not draw new ones. This replaces every visual rule of `brief-t2-cc.md` and `brief-t2b-cc.md`. Read `AGENTS.md` and `docs/systemmd/README.md` first. Run GitNexus impact before editing a symbol. No commit, no new packages.

Owned files: `frontend/src/app/admin/**`, `frontend/src/features/admin/**`, the admin keys in `frontend/src/lib/i18n.ts`. Read only: `app/(dashboard)/layout.tsx`, `_mobile/MobileBottomNav.tsx`, `components/ui/page-header.tsx`, `components/mobile/MobileHeaderBar.tsx`, `HistoryPageContainer.tsx`, `MobileHistoryScreen` and its search field and chips.

1. Fonts: delete every `font-quicksand`, `font-patrick` and `[font-family:...]` in the admin files. The admin inherits the body font like the user app.
2. Desktop shell (`md` and up): the same as the user app, class for class. Page background `#FFFBEB`; fixed white sidebar 225px wide with the same border; logo `/MA6.png`, app name and a second line "Quản trị" (en "Admin"); nav items with a Lucide icon (Users, History or ScrollText) in the same active and inactive styles as the important items of the user sidebar; "Đăng xuất" at the bottom with the LogOut icon in the same style; the same 14 high cream top bar with the collapse button. Remove the dark bar and the "Tài khoản admin" text.
3. Phone shell (below `md`): `MobileHeaderBar` with the page title and a sign-out icon button as `action`, and a fixed white bottom nav in the style of `MobileBottomNav` with two items (Tài khoản, Nhật ký). Remove the tab row and the big heading on phones. Leave room for the bottom nav and the safe area; toasts sit above it as in the user layout.
4. Page title on desktop: the shared `PageHeader` (yellow bar) with title and one short subtitle.
5. Content on desktop: a white card with the same border, radius and padding as the history page card, holding search, filter and list. Search and filter reuse the sizes, borders, radius and font weights of the history page. The filter stays a dropdown.
6. Rows: text sizes and weights as in history rows (title semibold or bold, details `text-sm` or `text-xs` in `text-pencil-gray`), no thin font weights, no dark borders or outlines, dividers `border-paper-line`.
7. Phone account row: compact, two lines instead of the current stacked label and value list. Line 1: avatar, name, status with dot at the right. Line 2: page, device and last seen joined with a comma in gray. Tapping still expands to the details, "Xem nhật ký" and "Khóa".
8. Phone activity row: line 1 name and time, line 2 action and device.
9. Keep all behaviour: search, filter, polling, expand, one lock confirmation, unlock, links, loading, empty and error states, guard. Every target at least 44px on phones. No sideways scrolling at 360px.
10. Split files so none passes 200 lines. No em or en dashes. Remove i18n keys that are no longer used, in both languages.

Do not start, stop or build anything on port 3000. Run `npx --no-install tsc --noEmit` and eslint on your files. End with the Status line, commands and exit codes, and concerns.
