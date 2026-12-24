# Phase 07: Home screen (/dashboard and /wallets/dashboard)

## Overview
- Worker: **omp**. Effort 4h. Depends 05. `/dashboard` re-exports `wallets/dashboard/page.tsx`, so one switch covers both routes.
- Also creates the shared mobile history row used by phases 09 and 10.

## Read first
`frontend/src/app/(dashboard)/wallets/dashboard/page.tsx` (data loading, totals), its `components/` (SummaryCards, StatsCards, DailyLimitCard, SpendingChart, WalletsPanel, RecentHistoryPanel), `features/history/utils/historyAmount.ts`, `historyKind.ts`, `features/history/components/HistoryRow.tsx`, `features/history/api/history.ts` (`getHistory`, `getDailySpendingLimit`, `getSpendingStats`, `subscribeToHistoryRefresh`), mockup `app.js` `pages.home`, `tRow`, `days`. Parity rows "Home" in phase-00.

## Owned files
Create:
- `frontend/src/features/history/utils/mobileHistoryKind.ts`: pure `getMobileHistoryKind(dto)` -> `"out"|"in"|"debt"|"repay"|"move"` (transferId -> move; `isRepayNote` -> repay; payerMode != null with partner -> debt; amount > 0 -> in; else out) and `getMobileHistoryDisplay(dto)` -> `{ sign: "+"|"-"|"", tone, walletUnchanged, sub }` reusing `historyAmount.ts` rules (do not re-derive sign logic that already exists).
- `frontend/src/features/history/components/mobile/MobileHistoryRow.tsx`: `MobileListRow` with initial avatar, title = note without repay marker or kind label, sub = "wallet, parent" / "partner, wallet" / moveSub, right = signed `formatVnd` amount + "Ví không đổi" small line; badges for kind tag, locked, missing debt (used fully in phase-10); links to `/history/[id]`.
- `frontend/src/features/history/components/mobile/MobileHistoryDayGroups.tsx`: groups by local date; labels Hôm nay / Hôm qua / date via `dateLocale`.
- In `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/`:
  - `useMobileHomeData.ts`: same sources as the desktop page (`useWallets`, `useDebtPartners`, `getHistory({ page: 1, pageSize: 5 })`, `getDailySpendingLimit`, refresh via `subscribeToHistoryRefresh`); computes netWorth, totalCash, receivable, payable exactly like the desktop page (copy the 4 formulas; do not edit the desktop page).
  - `MobileHomeScreen.tsx`: `useMobileHeader({ title: home })`; loading skeleton, error + retry; composes sections below.
  - `MobileHomeHero.tsx`: hero netWorth + split receivable/payable (mockup) + ADDED "Tiền trong ví" line.
  - `MobileDailyLimitGroup.tsx`: spent / limit + bar (red when over) (mockup) + ADDED left/over line; ADDED off-state row linking `/profile`.
  - `MobileSpendingChart.tsx`: ADDED period chips (day/month/quarter, fixed N 7/6/4, Q3), bars like mockup `.week` (today/latest bar amber-ring, others `#F3DFA2`), value labels in k (hidden when privacy on), ADDED dashed limit line and "x ngày vượt giới hạn" caption for day period; own fetch `getSpendingStats(period, n)`, refetch on history refresh; loading/error/no-data states.
  - `MobileHomeStats.tsx`: ADDED "Số liệu" group: wallets count row, partners count row (subs per keys).
  - `MobileHomeWallets.tsx`: ADDED sec "Ví" + "Xem tất cả" (`/wallets`), parent rows with child count + balance, default marker in sub.
  - Recent: sec "Gần đây" + "Xem tất cả" (`/history`) + `MobileHistoryRow` x5 (inside `MobileHomeScreen`).
Modify:
- `frontend/src/app/(dashboard)/wallets/dashboard/page.tsx`: rename default to `WalletDashboardDesktopPage` (body unchanged), new default `ResponsiveSwitch`. DESKTOP IMPACT: wrapper only. `dashboard/page.tsx` untouched.

## Section order (mockup first, ADDED after)
Hero, daily limit, Gần đây, Chi tiêu chart, Số liệu, Ví.

## i18n keys used
`t.mobile.home.*`, `t.mobile.history.*` (row), `t.mobile.common.*`.

## Acceptance criteria
- Every Home row of phase-00 visible at 375px; privacy hides all amounts (`formatVnd` + re-render on `hideAmount`).
- Desktop `/dashboard` and `/wallets/dashboard` pixel-identical.
- Mobile fetch count on client navigation = desktop fetch count (DevTools).

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/wallets/dashboard" src/features/history/components/mobile src/features/history/utils/mobileHistoryKind.ts`

## Risks
Spending stats label formats per period (reuse SpendingChart label parsing as reference; small copy acceptable). Rollback: revert page file.
