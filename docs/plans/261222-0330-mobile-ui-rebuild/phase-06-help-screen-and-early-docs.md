# Phase 06: Help screen (mobile) and early docs rules

## Overview
- Worker: **cc**. Effort 2.5h. Depends 01, 03 (needs `useMobileHeader` and primitives). Runs in parallel with omp 04/05.

## Read first
`frontend/src/app/(dashboard)/help/page.tsx` (existing sections and `t.help.page.*` keys), mockup `app.js` `pages.help`, `index.html` `details/summary` CSS, phase-02 component APIs, `docs/systemmd/frontend/03-design-system.md`, `07-coding-rules.md`, `02-layout-and-navigation.md`, `01-architecture-and-folders.md`, `docs/docs/frontend/design-system.md`.

## Owned files
- Create `frontend/src/app/(dashboard)/help/_mobile/MobileHelpScreen.tsx`: `useMobileHeader({ title: t.mobile.shell.help })`; group "Hỏi nhanh" with 3 `details` rows (`t.mobile.help.q1..a3`, mockup); then ADDED sec "Hướng dẫn chi tiết" with one `details` row per existing help section, body = the same text the desktop page renders from `t.help.page.*` (reuse keys, no new copy). Chevron rotates on open; reduced motion respected.
- Modify `frontend/src/app/(dashboard)/help/page.tsx`: rename default export to `HelpDesktopPage` (unchanged body), new default `ResponsiveSwitch`. DESKTOP IMPACT: wrapper only.
- Modify docs:
  - `docs/systemmd/frontend/03-design-system.md`, "Shared primitives": add rule "Exception: the big entry amount in mobile entry sheets (`BigAmount`) shows the suffix `đ` instead of `vnd`; all other displayed money uses `formatVnd`." Source `frontend/src/components/mobile/BigAmount.tsx`. Also list `components/mobile/*` primitives and new tokens.
  - `docs/systemmd/frontend/07-coding-rules.md`, "Copy, money, and dates": same exception, link to 03.
  - `docs/docs/frontend/design-system.md`: palette rows for `amber-ink`, `amber-ring`, `money-green #15803D` (pending Q8), `paper-chip`, `paper-line`, `note-yellow-soft`, `mint-soft`; "Mobile shell" section: bottom nav + sheets below md, desktop sidebar unchanged.
  - `docs/systemmd/frontend/02-layout-and-navigation.md`: replace "Mobile navigation" bullets with the new shell (top bar via `useMobileHeader`, 5-slot nav, more sheet rows, centre button opens quick entry sheet, `/quick-deduct` and `/transfer` open the sheet on mobile).
  - `docs/systemmd/frontend/01-architecture-and-folders.md`: tree entries for `components/mobile/`, `hooks/` (no longer empty), `context/MobileChromeContext.tsx`, `_mobile/` route-private folders; rule "mobile screens are route-private `_mobile/` folders; mobile presentational blocks are shared in `components/mobile`; `ResponsiveSwitch` is the only way to split page bodies".

## Acceptance criteria
- Help at 375px shows mockup Q/A plus all desktop sections; desktop help pixel-identical.
- Docs: every path named exists (`ls` each), no em/en dashes, rules only (no plan logs).

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/help"`; `grep -rnP "[\x{2013}\x{2014}]" docs/systemmd/frontend` (no new hits).

## Risks / rollback
Low. Revert files.
