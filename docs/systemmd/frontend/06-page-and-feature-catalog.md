# Frontend: page and feature catalog

This file maps every `page.tsx` under `frontend/src/app`, every folder under `frontend/src/features`, and the shared frontend modules. Follow the architecture rules in [01-architecture-and-folders.md](01-architecture-and-folders.md), route behavior in [02-layout-and-navigation.md](02-layout-and-navigation.md), API conventions in [04-data-fetching-and-state.md](04-data-fetching-and-state.md), and push behavior in [05-pwa-and-service-worker.md](05-pwa-and-service-worker.md).

Total: 22 `page.tsx` files, counted on 2026-12-26.

## Page catalog

Every `page.tsx` has one row. "Login" describes the route guard: `(auth)` and `/` are public, `(dashboard)` pages sit under the client-side dashboard layout, and `/admin` pages sit under the client-side admin layout. The dashboard layout calls `GET /api/users/profile` on mount, repeats that check every 60 seconds, sends an admin profile to `/admin`, calls `usePresence` for `POST /api/presence`, calls `POST /api/auth/logout` on sign out, and redirects to `/login` on failure. The admin layout calls `GET /api/users/profile` once; a normal user goes to `/dashboard` and a failed call goes to `/login`. `apiFetch` retries one `POST /api/auth/refresh` on a 401 response. There is no Next.js middleware or proxy file.

| Page file | Route | Purpose | Main component | Mobile screen | Feature folders | API endpoints used | Login |
|---|---|---|---|---|---|---|---|
| `frontend/src/app/page.tsx` | `/` | Public landing page with marketing sections; `RootAuthGate` checks an existing session and redirects signed-in users to `/admin` when `isAdmin`, otherwise `/dashboard`. | Landing sections in `Home`; `RootAuthGate` | none (landing unchanged) | `home`, `auth` | `POST /api/auth/refresh` | No |
| `frontend/src/app/(auth)/login/page.tsx` | `/login` | Login form, links to registration and password recovery; admin sessions go to `/admin`, other sessions to `/dashboard`; a locked account shows the translated locked message. | `LoginPage` with `LoginForm` | `frontend/src/app/(auth)/login/_mobile/MobileLoginScreen.tsx` | `auth`, `admin` | `POST /api/auth/login` | No |
| `frontend/src/app/(auth)/register/page.tsx` | `/register` | Registration form with password requirements; the mobile screen shows the same four requirement chips, with the length chip requiring 6+ characters matching `createRegisterSchema`. | `RegisterPage` with `RegisterForm` | `frontend/src/app/(auth)/register/_mobile/MobileRegisterScreen.tsx` | `auth` | `POST /api/auth/register` | No |
| `frontend/src/app/(auth)/forgot-password/page.tsx` | `/forgot-password` | Request a password reset email by username or email. | `ForgotPasswordPage` | `frontend/src/app/(auth)/forgot-password/_mobile/MobileForgotScreen.tsx` | `auth` | `POST /api/auth/forgot-password` | No |
| `frontend/src/app/(auth)/reset-password/page.tsx` | `/reset-password` | Reset password using the `token` query parameter. | `ResetPasswordPage` with `ResetPasswordForm` | `frontend/src/app/(auth)/reset-password/_mobile/MobileResetScreen.tsx` | `auth` | `POST /api/auth/reset-password` | No |
| `frontend/src/app/(dashboard)/page.tsx` | `/` inside `(dashboard)` route group | Redirect-only page to `/dashboard`; no visible UI. | `DashboardPage` calling `redirect("/dashboard")` | none (redirect only) | none | none | No, redirect only; target requires login |
| `frontend/src/app/(dashboard)/dashboard/page.tsx` | `/dashboard` | Thin wrapper that re-exports the wallet dashboard page component. | `WalletDashboardPage` from `wallets/dashboard/page` | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeScreen.tsx` (same as `/wallets/dashboard`) | `wallet`, `debt`, `history` | `GET /api/wallets`, `GET /api/debtpartners`, `GET /api/transactions` (`page=1&pageSize=5` via `getHistory`), `GET /api/transactions/daily-spending-limit`, `GET /api/transactions/spending-stats` | Yes |
| `frontend/src/app/(dashboard)/quick-deduct/page.tsx` | `/quick-deduct` | Desktop tabbed entry forms for quick debt recording and wallet cash adjustment; the forms show a group field when money leaves the wallet. Mobile opens the quick entry sheet in spend mode and replaces the route with `/dashboard`. | `QuickDeductPage` with `QuickDebtForm` and `AdjustmentForm` | `frontend/src/app/(dashboard)/_mobile/quick-entry/MobileQuickRouteRedirect.tsx` | `transaction`, `spending-groups`, `wallet`, `debt` | `GET /api/wallets`, `GET /api/debtpartners`, `GET /api/spendinggroups`, `POST /api/transactions/quick-deduct`, `POST /api/transactions/adjustment`; group picker create and edit on `/api/spendinggroups` | Yes |
| `frontend/src/app/(dashboard)/wallets/page.tsx` | `/wallets` | Parent wallet list with stats, search, sort, create/edit/delete dialogs, and default-child marker. | `WalletsPage` | `frontend/src/app/(dashboard)/wallets/_mobile/MobileWalletsScreen.tsx` | `wallet`, `user` | `GET /api/wallets`, `POST /api/wallets`, `PUT /api/wallets/{id}`, `DELETE /api/wallets/{id}`, `GET /api/users/preferences`, `PUT /api/users/default-wallet` | Yes |
| `frontend/src/app/(dashboard)/wallets/dashboard/page.tsx` | `/wallets/dashboard` | Wallet and debt dashboard with summary cards, stats, charts, daily limit, wallet panel, and recent history panel. | `WalletDashboardPage` with route-private `wallets/dashboard/components` | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeScreen.tsx` | `wallet`, `debt`, `history` | `GET /api/wallets`, `GET /api/debtpartners`, `GET /api/transactions` (`page=1&pageSize=5`), `GET /api/transactions/daily-spending-limit`, `GET /api/transactions/spending-stats` | Yes |
| `frontend/src/app/(dashboard)/wallets/[id]/page.tsx` | `/wallets/[id]` | Parent wallet detail with child wallets, default-wallet controls, edit/create/detach dialogs, and wallet balance adjustment. | `WalletDetailPage` with `AdjustBalanceDialog` | `frontend/src/app/(dashboard)/wallets/_mobile/MobileWalletDetailScreen.tsx` | `wallet`, `user`, `spending-groups` | `GET /api/wallets`, `GET /api/users/preferences`, `PUT /api/users/default-wallet`, `POST /api/wallets`, `PUT /api/wallets/{id}`, `DELETE /api/wallets/{id}`, `POST /api/wallets/{id}/adjust-balance` | Yes |
| `frontend/src/app/(dashboard)/wallet/page.tsx` | `/wallet` | Legacy compatibility wallet list page; renders `WalletList` from the wallet feature. | `WalletPage` | none (legacy route unchanged) | `wallet` | `GET /api/wallets`, `DELETE /api/wallets/{id}` | Yes |
| `frontend/src/app/(dashboard)/workspace/page.tsx` | `/workspace` | Legacy placeholder workspace; `?tab=quick-deduct` redirects to `/quick-deduct`, `?tab=history` redirects to `/history`, otherwise placeholder cards. | `WorkspacePage` with page-local `tabMap` | none (legacy route unchanged) | none | none | Yes |
| `frontend/src/app/(dashboard)/history/page.tsx` | `/history` | History list with search, wallet filter, kind filters with help dialog, sort, and pagination, plus day and by-group tabs. | `HistoryPage` with `HistoryPageContainer` | `frontend/src/app/(dashboard)/history/_mobile/MobileHistoryScreen.tsx` | `history`, `spending-groups`, `wallet` | `GET /api/transactions` (query `search`, `walletId`, `partnerId`, `page`, `pageSize`), `GET /api/wallets`, `GET /api/transactions/spending-stats/by-group` (`month`) | Yes |
| `frontend/src/app/(dashboard)/history/[id]/page.tsx` | `/history/[id]` | Thin wrapper for transaction detail, note/date edit, debt edit, delete, group card, and wallet adjustment switch; the mobile edit sheet uses a native `datetime-local` input to keep the time of day. | `HistoryDetailPage` with `TransactionDetailPage` and `GroupCard` | `frontend/src/app/(dashboard)/history/_mobile/MobileTransactionDetailScreen.tsx` | `history`, `debt`, `spending-groups` | `GET /api/transactions/{id}`, `PUT /api/transactions/{id}`, `DELETE /api/transactions/{id}`, `PUT /api/transactions/{id}/spending-group`, `PUT /api/transactions/{id}/balance-adjustment`, `GET /api/debtpartners`, `GET /api/spendinggroups` (group picker create/edit on `/api/spendinggroups`) | Yes |
| `frontend/src/app/(dashboard)/partners/page.tsx` | `/partners` | Debt partner cards, search, create/edit/delete, default partner, and repayment dialog. | `PartnersPage` | `frontend/src/app/(dashboard)/partners/_mobile/MobilePartnersScreen.tsx` | `debt`, `user`, `wallet`, `transaction` | `GET /api/debtpartners`, `POST /api/debtpartners`, `PUT /api/debtpartners/{id}`, `DELETE /api/debtpartners/{id}`, `GET /api/users/preferences`, `PUT /api/users/default-partner`, `GET /api/wallets`, `POST /api/transactions/quick-deduct` | Yes |
| `frontend/src/app/(dashboard)/partners/[id]/page.tsx` | `/partners/[id]` | Mobile-only partner detail: balance hero, default partner switch, repay action opening the quick entry sheet, paginated partner history, edit and delete sheets. Desktop redirects to `/partners`. | `PartnerDetailPage` with `MobilePartnerDetailScreen`; desktop branch is `DesktopRedirect` | `frontend/src/app/(dashboard)/partners/_mobile/MobilePartnerDetailScreen.tsx` | `debt`, `history`, `user`, `wallet`, `transaction` | `GET /api/debtpartners`, `GET /api/debtpartners/{id}`, `PUT /api/debtpartners/{id}`, `DELETE /api/debtpartners/{id}`, `GET /api/transactions` (`partnerId`, `page`, `pageSize`), `GET /api/users/preferences`, `PUT /api/users/default-partner`, `GET /api/wallets`, `POST /api/transactions/quick-deduct` | Yes |
| `frontend/src/app/(dashboard)/transfer/page.tsx` | `/transfer` | Desktop internal transfer form with wallet balance panel and validation; mobile opens the quick entry sheet in move mode and replaces the route with `/dashboard`. | `TransferPage` with `TransferForm` | `frontend/src/app/(dashboard)/_mobile/quick-entry/MobileQuickRouteRedirect.tsx` | `transfers` | `GET /api/wallets` (`getTransferWallets`), `POST /api/transfers` | Yes |
| `frontend/src/app/(dashboard)/help/page.tsx` | `/help` | Static bilingual help guide using accordions; no server data. The mobile screen shows the three quick Q&A rows plus the detailed guide sections. | `HelpPage` | `frontend/src/app/(dashboard)/help/_mobile/MobileHelpScreen.tsx` | none | none | Yes |
| `frontend/src/app/(dashboard)/profile/page.tsx` | `/profile` | Account info, password dialog, language and privacy controls, daily spending limit, push settings, and reminder settings. | `ProfilePage`, `PushSettingsCard`, `ReminderSettingsSection` | `frontend/src/app/(dashboard)/profile/_mobile/MobileSettingsScreen.tsx` | `auth`, `user`, `push` | `GET /api/users/profile`, `GET /api/users/preferences`, `PUT /api/users/profile`, `PUT /api/users/password`, `PUT /api/users/daily-spending-limit`, `POST /api/auth/logout`, `GET /api/users/reminder-settings`, `PUT /api/users/reminder-settings`, `GET /api/push/public-key`, `POST /api/push/subscribe`, `DELETE /api/push/subscribe`, `POST /api/push/test` | Yes |
| `frontend/src/app/admin/page.tsx` | `/admin` | Admin accounts: search, one status filter dropdown with counts, account rows with online first, 15-second refresh while visible, expandable details, view log link, lock and unlock. | `AdminUsersPage` with `AdminUsersView` | none (same responsive view) | `admin`, `auth`, `user` | `GET /api/admin/users`, `POST /api/admin/users/{id}/lock`, `POST /api/admin/users/{id}/unlock`, `GET /api/users/profile` | Yes, admin only; a normal user goes to `/dashboard` |
| `frontend/src/app/admin/activity/page.tsx` | `/admin/activity` | Admin activity log: search, one type filter dropdown, UTC+7 day groups, "Xem thêm" cursor paging, optional person filter from `userId` and `name` query parameters with a clear button. | `AdminActivityPage` with `AdminActivityView` | none (same responsive view) | `admin`, `auth`, `user` | `GET /api/admin/activity`, `GET /api/users/profile` | Yes, admin only; a normal user goes to `/dashboard` |

Route-private components under `frontend/src/app/(dashboard)/wallets/dashboard/components`: `PeriodSummaryCard`, `SpendingChart`, `SpendingRangeDropdown`, `MonthlyChart` (exported but not imported by the current page tree), `DailyLimitCard`, `DebtsPanel`, `RecentHistoryPanel`, and `index.ts`. `SpendingChart` calls `getSpendingStats`; `PeriodSummaryCard` (desktop) and `_mobile/MobilePeriodSummary` use `usePeriodSummary` (`features/history/hooks`), which calls `getMonthlyStats(monthsToFetch())` and adds months into month, quarter or year totals with `summarize` (`features/history/utils/periodSummary.ts`); `RecentHistoryPanel` uses history display helpers and `PayerMode`. The home page (desktop and mobile) shows income and spending first and debts second: no net worth, wallet cash or wallet list. `DebtsPanel` (desktop) and `_mobile/MobileHomeDebts` take `useDebtPartners` data and use `summarizeDebts` (`features/debt/utils/debtSummary.ts`) for the "they owe me" and "I owe them" totals and the open debts, largest first.

Mobile page bodies live in route-private `_mobile/` folders next to each page and mount through `ResponsiveSwitch`. The dashboard shell `_mobile/` holds `MobileTopBar`, `MobileBottomNav`, `MobileMoreSheet`, and `quick-entry/`; the auth group has `_mobile/` for `MobileAuthFrame` and `useMobileAuthForm`, plus one `_mobile` folder per auth page. The history `_mobile/` also has `MobileGroupRows.tsx` for group and adjustment controls, and the wallets `_mobile/` has `MobileAdjustBalanceSheet.tsx` for balance adjustment. `frontend/src/app/(dashboard)/partners/[id]/page.tsx` is mobile only and its desktop branch redirects to `/partners`. The admin routes share `frontend/src/app/admin/layout.tsx` and the responsive `AdminShell`; they have no `_mobile` folder.

## Feature folders

Counts are files under each feature folder and exclude `frontend/src/features/README.md`. Empty folders are called out explicitly.

### `frontend/src/features/admin` (18 files)

- Purpose: admin accounts, activity feed, lock and unlock, admin access guard, and locked-account login message helper.
- Subfolders: `api/`, `components/`, `hooks/`, `types/`, `utils/`.
- Main components and hooks: `AdminShell`, `AdminUsersView`, `AdminUserRow`, `AdminUserExpanded`, `AdminFilterMenu`, `AdminSearchField`, `AdminStatePanel`, `AdminActivityView`, `AdminActivityRow`; hooks `useAdminUsers` (15-second visible poll and silent refresh), `useAdminActivity` (cursor paging), `useAdminGuard`, `useDebouncedValue`; utils `adminFormat` (UTC+7 dates, relative last seen, page and device labels, online-first sort, day grouping), `adminError`, `lockedAccount`.
- API functions: `getAdminUsers` `GET /api/admin/users` (query `search`, `status`); `getAdminActivity` `GET /api/admin/activity` (query `search`, `type`, `userId`, `before`, `take`); `lockUser` `POST /api/admin/users/{id}/lock`; `unlockUser` `POST /api/admin/users/{id}/unlock`.

### `frontend/src/features/auth` (6 files)

- Purpose: login, registration, password recovery, and the public landing session gate.
- Subfolders: `api/`, `components/`, `hooks/` (empty), `types/`, `utils/`.
- Main components and hooks: `LoginForm`, `RegisterForm`, `RootAuthGate`; no hooks. `types/auth.ts` has `LoginResponse` with `isAdmin`. `LoginForm` and `RootAuthGate` send admin sessions to `/admin`; the mobile login screen in `app/(auth)/login/_mobile` does the same and maps the locked account error. `utils/errorParser.ts` maps backend error bodies to general and field messages.
- API functions: `login` `POST /api/auth/login`; `register` `POST /api/auth/register`; `refreshSession` `POST /api/auth/refresh`; `logout` `POST /api/auth/logout`; `forgotPassword` `POST /api/auth/forgot-password`; `resetPassword` `POST /api/auth/reset-password`. These use raw `fetch`, not `apiFetch`.

### `frontend/src/features/debt` (10 files)

- Purpose: debt partners, balances, and repayment flows.
- Subfolders: `api/`, `components/`, `hooks/`, `types/`, `utils/`.
- Main components and hooks: hook `useDebtPartners`; components `DebtPartnerForm`, `HybridBalanceInput`, `PartnerMoneyDialog`, `PartnerNameDialog`, `PartnerRepaymentDialog`; `DebtPartnerList` exists but is referenced only by the unused `features/workspace` folder; `utils/debtSummary.ts` summarizes partner balances.
- API functions: `createDebtPartner` `POST /api/debtpartners`; `getDebtPartners` `GET /api/debtpartners`; `getDebtPartnerById` `GET /api/debtpartners/{id}` (used by the mobile partner detail fallback); `updateDebtPartner` `PUT /api/debtpartners/{id}`; `deleteDebtPartner` `DELETE /api/debtpartners/{id}`.

### `frontend/src/features/history` (29 files)

- Purpose: transaction history list, filters, day and by-group tabs, transaction detail, debt display/edit dialogs, spending group and wallet adjustment controls, amount and kind helpers, and mobile history rows and day groups.
- Subfolders: `api/`, `components/` (nested `TransactionDetail/` and `mobile/`), `hooks/`, `types/`, `utils/`.
- Main components and hooks: `HistoryPageContainer` (day and by-group `Tabs`); `HistoryFilters`, `HistoryList`, `HistoryRow` (shows `TransactionGroupTag`), `TransactionDetailPage`; `TransactionDetail/` contains `AmountCard`, `DebtDialog`, `DebtInfoCard`, `DeleteTransactionDialog`, `EditTransactionDialog`, `GroupCard`, `NoteCard`, `TransactionHeader`, `TransferDetailsCard`, `WalletInfoCard`, and `index.ts`; `components/mobile/` contains `MobileHistoryDayGroups` and `MobileHistoryRow`, which render day groups and rows, use `useMobileAmount`, show the group tag, and use `utils/mobileHistoryKind.ts`. Hooks: `useHistoryQueryState`, `usePeriodSummary`, `useTransactionGroup`. Utilities: `utils/historyKind.ts`, `utils/historyAmount.ts`, `utils/historyDayGroups.ts`, `utils/mobileHistoryKind.ts`, `utils/periodSummary.ts`, `utils/spendingRange.ts`. Types: `types/history.ts` re-exports `PayerMode` and adds `spendingGroupId`, `spendingGroupName`, `spendingGroupIcon`, `spendingGroupColor` and `isBalanceAdjustment`.
- API functions: `getMonthlyStats` `GET /api/transactions/monthly-stats` (with `months` query; called by `usePeriodSummary`); `getSpendingStats` `GET /api/transactions/spending-stats` (with `period` and `limit` query); `getDailySpendingLimit` `GET /api/transactions/daily-spending-limit`; `getHistory` `GET /api/transactions` (query `search`, `walletId`, `partnerId`, `page`, `pageSize`); `getHistoryItem` `GET /api/transactions/{id}`; `updateHistoryNote` `GET` then `PUT /api/transactions/{id}` (exported, not called by current UI); `deleteHistoryItem` `DELETE /api/transactions/{id}`; `updateTransactionDebt` `PUT /api/transactions/{id}`; `getHistoryByPartner` `GET /api/transactions` (with `partnerId`, `page`, `pageSize` query; used by mobile partner detail). `useTransactionGroup` calls `changeTransactionGroup` and `setTransactionAdjustment` from `features/spending-groups/api/spendingGroups.ts`. The module also exports frontend-only refresh listeners `subscribeToHistoryRefresh` and `triggerHistoryRefresh`.

### `frontend/src/features/home` (12 files)

- Purpose: public landing page sections and animated workflow mock panels.
- Subfolders: `components/`, containing `workflow-mocks/`.
- Main components and hooks: `HeroSection`, `ValuePropsSection`, `UseCaseCardsSection`, `WorkflowSection`, `TrustAndTestimonials`, `CTAFooterSection`, `ContactForm`; `workflow-mocks` contains `SetupUI`, `TransactionUI`, `ProcessingUI`, `ReviewUI`, `index.ts`. No hooks and no API folder.
- API functions: none. `ContactForm` currently prevents submit and logs to console without a backend call.

### `frontend/src/features/presence` (4 files)

- Purpose: page heartbeat for last seen and admin online status.
- Subfolders: `api/`, `hooks/`, `types/`, `utils/`.
- Main components and hooks: hook `usePresence` (mounted once by the dashboard layout; sends on pathname change and every 60 seconds while visible, stops while hidden, catches failures silently); no components.
- API functions: `sendPresence` `POST /api/presence` with `{ page }`. Types: `PRESENCE_PAGES` and `PresencePage`. Utilities: `presencePageForPath` maps URL paths to page keys.

### `frontend/src/features/push` (5 files)

- Purpose: Web Push permission, subscription, test notification, and reminder settings UI inside the profile push card.
- Subfolders: `api/`, `components/`, `hooks/`.
- Main components and hooks: hook `usePushNotifications` (service worker registration, subscribe, unsubscribe, test, language sync using `localStorage` key `ma6-debt.push-language`); components `PushSettingsCard`, `ReminderSettingsSection`, `ReminderToggle`.
- API functions: `getPushPublicKey` `GET /api/push/public-key`; `subscribeToPush` `POST /api/push/subscribe` (includes current `language`); `unsubscribeFromPush` `DELETE /api/push/subscribe`; `sendTestPush` `POST /api/push/test`.

### `frontend/src/features/spending-groups` (17 files)

- Purpose: spending big groups and groups, group picker and editor, by-group stats, transaction group tag and adjustment flag, and the wallet balance adjustment API.
- Subfolders: `api/`, `components/`, `hooks/`, `types/`, `utils/`.
- Main components and hooks: `BigGroupForm`, `GroupForm`, `GroupFormFields`, `GroupGlyph`, `GroupIcon`, `GroupRing`, `GroupStats`, `PickerList`, `SpendingGroupField`, `SpendingGroupPicker`, `TransactionGroupTag`; hooks `useSpendingGroups` (shared refresh listener, `findGroup`, `suggestedGroups`, `triggerSpendingGroupsRefresh`) and `useSpendingByGroup` (month stats, reloads on history refresh); utilities `month.ts` (`currentMonth`, `shiftMonth`, UTC+7) and `palette.ts` (`GROUP_COLORS`, `UNGROUPED_COLOR`, `GROUP_ICON_KEYS`, `groupColor`, `groupIcon`, `AdjustmentIcon`); types `spendingGroups.ts`.
- API functions: `getSpendingGroups` `GET /api/spendinggroups`; `createBigGroup` `POST /api/spendinggroups/big`; `updateBigGroup` `PUT /api/spendinggroups/big/{id}`; `createGroup` `POST /api/spendinggroups`; `updateGroup` `PUT /api/spendinggroups/{id}`; `getSpendingByGroup` `GET /api/transactions/spending-stats/by-group?month={month}`; `changeTransactionGroup` `PUT /api/transactions/{id}/spending-group`; `setTransactionAdjustment` `PUT /api/transactions/{id}/balance-adjustment`; `adjustWalletBalance` `POST /api/wallets/{id}/adjust-balance`.

### `frontend/src/features/transaction` (19 files)

- Purpose: quick debt recording and wallet cash adjustment forms, the mobile quick entry model, validation, and submit hooks, with optional spending group support.
- Subfolders: `api/`, `components/` (nested `QuickDebt/`), `hooks/`, `model/`, `types/`.
- Main components and hooks: hook `useTransactionSubmit` exporting `useQuickDeductSubmit` and `useCashAdjustmentSubmit` plus cross-feature refresh trigger `notifyTransactionSubmitSuccess`; components `QuickDebtForm` and `AdjustmentForm` (both render `SpendingGroupField` on spending rows), and `components/index.ts`; `QuickDebt/` contains `AmountInput`, `DebtAmountInput`, `FormSubmitButton`, `NoteInput`, `PartnerSelect`, `PayerModeToggle`, `WalletSelect`, `index.ts`. Models: `quickDeduct.ts`, `adjustment.ts`, `quickEntry.ts`, `index.ts`. `quickEntry.ts` holds the pure mobile quick entry state (including `groupId`), mode and split transitions, keypad input, validation, `showsGroupField`, and `buildQuickEntryRequest` mapping to adjustment, quick-deduct, and transfer requests with optional `spendingGroupId`. Types: `transaction.ts` defines the single shared `PayerMode` enum (`ToiTra = 0`, `PartnerTra = 1`), `AdjustmentDirection`, request DTOs with optional `spendingGroupId`, and response DTOs with group fields and `isBalanceAdjustment`.
- API functions: `quickDeductTransaction` `POST /api/transactions/quick-deduct`; `createCashAdjustment` `POST /api/transactions/adjustment`.

### `frontend/src/features/transactions` (0 files)

- Purpose: empty legacy folder from an older naming scheme. Its `components/`, `hooks/`, and `types/` subfolders are all empty, and nothing imports it.
- API functions: none. Do not confuse it with the active singular `features/transaction`.

### `frontend/src/features/transfers` (10 files)

- Purpose: internal transfer form, wallet balance panel, fields, actions, and Zod form types.
- Subfolders: `api/`, `components/`, `types/`.
- Main components and hooks: `TransferForm` with `AmountInputField`, `NoteInputField`, `SelectedWalletBalance`, `TransferFormActions`, `WalletBalancePanel`, `WalletSelectField`; no hooks.
- API functions: `getTransferWallets` `GET /api/wallets`; `createTransfer` `POST /api/transfers`.

### `frontend/src/features/user` (2 files)

- Purpose: account, preferences, defaults, daily limit, and reminder settings API plus the reminder settings hook.
- Subfolders: `api/`, `hooks/`.
- Main components and hooks: hook `useReminderSettings` (load, draft, dirty check, save, retry); no components. `types` in `userApi.ts` include `UserProfile` with optional `isAdmin`.
- API functions: `getUserPreferences` `GET /api/users/preferences`; `getProfile` `GET /api/users/profile`; `updateProfile` `PUT /api/users/profile`; `changePassword` `PUT /api/users/password`; `updateDefaultWallet` `PUT /api/users/default-wallet`; `updateDefaultPartner` `PUT /api/users/default-partner`; `updateDailySpendingLimit` `PUT /api/users/daily-spending-limit`; `getReminderSettings` `GET /api/users/reminder-settings`; `updateReminderSettings` `PUT /api/users/reminder-settings`.

### `frontend/src/features/wallet` (20 files)

- Purpose: wallet list, parent/child wallet detail, default-wallet controls, wallet CRUD, and wallet balance adjustment UI.
- Subfolders: `api/`, `components/` (nested `WalletDetail/` and `WalletsPage/`), `hooks/`, `types/`.
- Main components and hooks: hook `useWallets` plus `useCreateWallet`, `useUpdateWallet`, `useDeleteWallet`, refresh trigger `triggerWalletsRefresh`, and `useAdjustBalance`; components `WalletsPage/` contains `WalletsStats`, `WalletSearchSort`, `ParentWalletCard`, `WalletsDialogs`, `EmptyState`, `index.ts`; `WalletDetail/` contains `WalletHeader`, `WalletOverviewCard` (adjust button), `ChildWalletList` (adjust button), `WalletDialogs`, `index.ts`; shared feature components `WalletForm`, `WalletList`, `DetachWalletModal`, `AdjustBalanceDialog`; `AttachWalletModal` exists but is not imported anywhere.
- API functions: `createWallet` `POST /api/wallets`; `getWallets` `GET /api/wallets`; `getWalletById` `GET /api/wallets/{id}` (exported, not called by current UI); `updateWallet` `PUT /api/wallets/{id}`; `deleteWallet` `DELETE /api/wallets/{id}`. `useAdjustBalance` calls `adjustWalletBalance` from `features/spending-groups/api/spendingGroups.ts` instead of the wallet API module.

### `frontend/src/features/workspace` (3 files)

- Purpose: legacy workspace tab content for wallets and debt partners.
- Subfolders: `components/`.
- Main components and hooks: `WalletsTabContent`, `DebtPartnersTabContent`, and `index.ts`; no hooks.
- API functions: none of its own; its components call wallet and debt hooks if rendered. This folder is not imported by any current route or module, and `/workspace` renders its own placeholder instead.

## Shared components, contexts, hooks, and lib

### Components

- `frontend/src/components/Providers.tsx`: root client wrapper, renders `LanguageProvider` around children. Use it only from the root layout.
- `frontend/src/components/ui/accordion.tsx`: `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`; use for collapsible help or FAQ sections.
- `frontend/src/components/ui/button.tsx`: `Button`, `buttonVariants`; use for actions and links styled as buttons.
- `frontend/src/components/ui/card.tsx`: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`; use for grouped dashboard and form surfaces.
- `frontend/src/components/ui/dialog.tsx`: `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`, `DialogClose`; use for focused confirmations and forms.
- `frontend/src/components/ui/form.tsx`: `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`; use with React Hook Form fields.
- `frontend/src/components/ui/input.tsx`: `Input`; base text input primitive.
- `frontend/src/components/ui/label.tsx`: `Label`; accessible form label primitive.
- `frontend/src/components/ui/page-header.tsx`: `PageHeader`; standard page title, description, and optional action children.
- `frontend/src/components/ui/sonner.tsx`: `Toaster`, the only toast surface (light white pill, top of the screen, no props); mounted once by the auth, dashboard and admin layouts.
- `frontend/src/components/ui/tabs.tsx`: `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`; use for sibling views, including the history day and by-group tabs.
- Mobile presentational primitives live in `frontend/src/components/mobile`:
  - `frontend/src/components/mobile/ResponsiveSwitch.tsx`: `ResponsiveSwitch`; the only way to split page bodies; renders the desktop tree in `hidden md:contents` or the mobile tree in `md:hidden` using `useIsMobile`.
  - `frontend/src/components/mobile/BottomSheet.tsx`: `BottomSheet`; Radix Dialog bottom sheet with drag handle, `94dvh` max height, safe-area padding, footer slot, slide transition through `ease-sheet`, and reduced-motion handling.
  - `frontend/src/components/mobile/ActionSheet.tsx`: `ActionSheet`, `ActionSheetItem`; action rows inside `BottomSheet`, with optional danger tone.
  - `frontend/src/components/mobile/BigAmount.tsx`: `BigAmount`; big money display button with sign, tone, active caret, bump animation, and injected `currencyLabel`.
  - `frontend/src/components/mobile/Keypad.tsx`: `Keypad`; `1` to `9`, `000`, `0`, and delete keys; `onKey` receives `0`..`9`, `000`, or `del`.
  - `frontend/src/components/mobile/MobileChips.tsx`: `MobileChips`; horizontal `chips` or segmented `seg` control.
  - `frontend/src/components/mobile/MobileGroup.tsx`: `MobileGroup`, `MobileDayLabel`, `MobileSectionHeader`, `MobileEmptyText`; white rounded group, optional sticky day label, section title with action, and empty text.
  - `frontend/src/components/mobile/MobileHeaderBar.tsx`: `MobileHeaderBar`; title with optional sub title, back button, action, and eye slot.
  - `frontend/src/components/mobile/MobileHero.tsx`: `MobileHero`; yellow hero card with label, value, optional split items, and children.
  - `frontend/src/components/mobile/MobileListRow.tsx`: `MobileListRow`, `MobileTone`; avatar, title, sub, value, tone, chevron; renders as a Next `Link`, button, or row.
  - `frontend/src/components/mobile/MobileSearchField.tsx`: `MobileSearchField`; search input row with label and optional placeholder.
  - `frontend/src/components/mobile/MobileSwitchRow.tsx`: `MobileSwitchRow`; native button with `role="switch"` and `aria-checked`.
  - `frontend/src/components/mobile/MobileTextField.tsx`: `MobileTextField`; labeled input with error text and optional password visibility toggle.
  - `frontend/src/components/mobile/MobileValueRow.tsx`: `MobileValueRow`; label on the left, value on the right, optional sub text, avatar, and chevron.
- Component tokens, palette, and usage rules live in [03-design-system.md](03-design-system.md) and the canonical [design-system.md](../../docs/frontend/design-system.md).

### Contexts

- `frontend/src/context/LanguageContext.tsx`: `LanguageProvider` and `useLanguage()` returning `locale`, `setLocale`, `t`, and `dateLocale`; persists to `localStorage` key `ma6-debt.locale`; use in client components for copy, date locale, and language switching.
- `frontend/src/context/PrivacyContext.tsx`: `PrivacyProvider`, `usePrivacy()`, and `PRIVACY_STORAGE_KEY` (`ma6_hide_amount`); exposes `hideAmount`, `tempShow`, `formatAmount`, `setHideAmount`, `toggleHideAmount`, `setTempShow`; mounted by the dashboard layout and used by amount displays and settings.
- `frontend/src/context/MobileChromeContext.tsx`: `MobileChromeProvider`, `useMobileHeader`, `useMobileHeaderValue`, `useMobileChrome`, `MobileHeaderConfig`, and `QuickEntryRequest`; holds the mobile top-bar config, quick entry request, and more-sheet open state; mounted by the dashboard layout. Mobile screens register their header with `useMobileHeader`; the quick entry sheet and mobile navigation use `useMobileChrome`.

### Hooks and types

- `frontend/src/hooks/useIsMobile.ts`: `useIsMobile`; `useSyncExternalStore` on `(max-width: 767.98px)` with server snapshot `false`; used by `ResponsiveSwitch`.
- `frontend/src/hooks/useMobileAmount.ts`: `useMobileAmount`; returns `masked`, `plain(n)` for mobile lists (bare comma numbers), and `withCurrency(n)` for heroes and big amounts (comma numbers plus `t.mobile.common.currency`); respects `hideAmount` and `tempShow`.
- `frontend/src/hooks/usePhysicalKeypad.ts`: `usePhysicalKeypad(enabled, onKey)`; maps window `keydown` digits and Backspace to `0`..`9` and `del`, ignoring events from inputs, textareas, and editable elements.
- `frontend/src/types`: empty. Shared cross-feature types do not exist yet; feature types and `lib` types live with their owners.

### Lib modules

- `frontend/src/lib/apiClient.ts`: `apiFetch` (base URL, JSON content type, bearer header, credentials, one refresh retry), `handleApiError`, `getStoredAccessToken`, `getStoredRefreshToken`, `setStoredTokens`, `clearStoredTokens`; `getAuthHeaders` is exported but deprecated and unused.
- `frontend/src/lib/i18n.ts`: `vi`, `en` (both contain the `mobile`, `admin` and `spendingGroups` dictionaries), `dictionaries`, `supportedLocales`, `defaultLocale`, `localeStorageKey`, `localeDateTags`, `isLocale`; `en` is typed from `vi`. Use through `useLanguage()`.
- `frontend/src/lib/utils.ts`: `cn` class merging helper and `formatVnd` desktop money display formatter. Desktop displayed amounts use `formatVnd`; mobile money display uses `useMobileAmount` and `BigAmount` per [03-design-system.md](03-design-system.md). Use `cn` for conditional Tailwind classes.
- `frontend/src/lib/utils/numericInput.ts`: `handleNumericKeyDown`, `formatNumericValue` (used by `maskSignedAmount`), and `parseNumericInput`; use for numeric text inputs.
- `frontend/src/lib/utils/foldText.ts`: `foldText`; NFD normalization, strips combining marks, maps `đ` and `Đ` to `d` and `D`, and lowercases; used for mobile wallet and partner search.
- `frontend/src/lib/utils/keypadValue.ts`: `applyKeypadKey(value, key, { fresh, max })`; pure reducer for the on-screen keypad keys `0`..`9`, `000`, and `del`; used by the mobile quick entry model.

## API endpoint index

All `/api/...` paths referenced by frontend source. Dynamic segments use `{id}` and `{...}` notation here; the request code uses template literals or query strings.

| Method | Path | Frontend owner |
|---|---|---|
| `POST` | `/api/auth/login` | `features/auth/api/auth.ts` |
| `POST` | `/api/auth/register` | `features/auth/api/auth.ts` |
| `POST` | `/api/auth/refresh` | `features/auth/api/auth.ts`, `lib/apiClient.ts` |
| `POST` | `/api/auth/logout` | `features/auth/api/auth.ts` |
| `POST` | `/api/auth/forgot-password` | `features/auth/api/auth.ts` |
| `POST` | `/api/auth/reset-password` | `features/auth/api/auth.ts` |
| `GET` | `/api/admin/users` | `features/admin/api/adminApi.ts` |
| `GET` | `/api/admin/activity` | `features/admin/api/adminApi.ts` |
| `POST` | `/api/admin/users/{id}/lock` | `features/admin/api/adminApi.ts` |
| `POST` | `/api/admin/users/{id}/unlock` | `features/admin/api/adminApi.ts` |
| `POST` | `/api/presence` | `features/presence/api/presence.ts` |
| `GET` | `/api/debtpartners` | `features/debt/api/debtPartners.ts` |
| `POST` | `/api/debtpartners` | `features/debt/api/debtPartners.ts` |
| `GET` | `/api/debtpartners/{id}` | `features/debt/api/debtPartners.ts` |
| `PUT` | `/api/debtpartners/{id}` | `features/debt/api/debtPartners.ts` |
| `DELETE` | `/api/debtpartners/{id}` | `features/debt/api/debtPartners.ts` |
| `GET` | `/api/push/public-key` | `features/push/api/pushApi.ts` |
| `POST` | `/api/push/subscribe` | `features/push/api/pushApi.ts` |
| `DELETE` | `/api/push/subscribe` | `features/push/api/pushApi.ts` |
| `POST` | `/api/push/test` | `features/push/api/pushApi.ts` |
| `GET` | `/api/spendinggroups` | `features/spending-groups/api/spendingGroups.ts` |
| `POST` | `/api/spendinggroups/big` | `features/spending-groups/api/spendingGroups.ts` |
| `PUT` | `/api/spendinggroups/big/{id}` | `features/spending-groups/api/spendingGroups.ts` |
| `POST` | `/api/spendinggroups` | `features/spending-groups/api/spendingGroups.ts` |
| `PUT` | `/api/spendinggroups/{id}` | `features/spending-groups/api/spendingGroups.ts` |
| `GET` | `/api/transactions` | `features/history/api/history.ts` |
| `GET` | `/api/transactions/{id}` | `features/history/api/history.ts` |
| `PUT` | `/api/transactions/{id}` | `features/history/api/history.ts` |
| `DELETE` | `/api/transactions/{id}` | `features/history/api/history.ts` |
| `PUT` | `/api/transactions/{id}/spending-group` | `features/spending-groups/api/spendingGroups.ts` |
| `PUT` | `/api/transactions/{id}/balance-adjustment` | `features/spending-groups/api/spendingGroups.ts` |
| `POST` | `/api/transactions/quick-deduct` | `features/transaction/api/transactions.ts` |
| `POST` | `/api/transactions/adjustment` | `features/transaction/api/transactions.ts` |
| `GET` | `/api/transactions/monthly-stats` | `features/history/api/history.ts` |
| `GET` | `/api/transactions/spending-stats` | `features/history/api/history.ts` |
| `GET` | `/api/transactions/spending-stats/by-group` | `features/spending-groups/api/spendingGroups.ts` |
| `GET` | `/api/transactions/daily-spending-limit` | `features/history/api/history.ts` |
| `POST` | `/api/transfers` | `features/transfers/api/transfers.ts` |
| `GET` | `/api/users/preferences` | `features/user/api/userApi.ts` |
| `GET` | `/api/users/profile` | `features/user/api/userApi.ts` |
| `PUT` | `/api/users/profile` | `features/user/api/userApi.ts` |
| `PUT` | `/api/users/password` | `features/user/api/userApi.ts` |
| `PUT` | `/api/users/default-wallet` | `features/user/api/userApi.ts` |
| `PUT` | `/api/users/default-partner` | `features/user/api/userApi.ts` |
| `PUT` | `/api/users/daily-spending-limit` | `features/user/api/userApi.ts` |
| `GET` | `/api/users/reminder-settings` | `features/user/api/userApi.ts` |
| `PUT` | `/api/users/reminder-settings` | `features/user/api/userApi.ts` |
| `GET` | `/api/wallets` | `features/wallet/api/wallets.ts`, `features/transfers/api/transfers.ts` |
| `POST` | `/api/wallets` | `features/wallet/api/wallets.ts` |
| `GET` | `/api/wallets/{id}` | `features/wallet/api/wallets.ts` |
| `POST` | `/api/wallets/{id}/adjust-balance` | `features/spending-groups/api/spendingGroups.ts` |
| `PUT` | `/api/wallets/{id}` | `features/wallet/api/wallets.ts` |
| `DELETE` | `/api/wallets/{id}` | `features/wallet/api/wallets.ts` |
