# Frontend: data fetching and state

## API client

- All authenticated calls go through `apiFetch(url, options)`. It prefixes the API base URL, adds `Content-Type` and `Authorization: Bearer` headers, and sends `credentials: "include"`.
  Source: `frontend/src/lib/apiClient.ts`
- Base URL comes from env var `NEXT_PUBLIC_API_URL`, read in `apiClient.ts` and `features/auth/api/auth.ts`; it is a build-time arg in the Docker build. Never hard-code hosts elsewhere.
  Source: `frontend/src/lib/apiClient.ts`, `frontend/Dockerfile`
- Each feature wraps endpoints in its own `api/` module and returns typed data; components never call `fetch` directly.
  Source: `frontend/src/features/push/api/pushApi.ts`, `frontend/src/features/user/api/userApi.ts`
- New API modules: `features/admin/api/adminApi.ts` for admin users and activity, `features/presence/api/presence.ts` for the heartbeat, and `features/spending-groups/api/spendingGroups.ts` for groups, by-group stats, transaction group and adjustment flags, and wallet balance adjustment.
  Source: `frontend/src/features/admin/api/adminApi.ts`, `frontend/src/features/presence/api/presence.ts`, `frontend/src/features/spending-groups/api/spendingGroups.ts`

## Errors

- After `apiFetch`, check `response.ok` and call `handleApiError(response)`; it throws the parsed JSON body, or `{ message }` when the body is not JSON.
  Source: `frontend/src/lib/apiClient.ts` (`handleApiError`)
- Form errors are mapped to general and per-field messages by the auth error parser.
  Source: `frontend/src/features/auth/utils/errorParser.ts`
- Login screens also use `isLockedAccountError` from `features/admin/utils/lockedAccount.ts`. It matches `errors.Unauthorized` with `This account has been locked.` and shows `t.admin.loginLocked` on both desktop and mobile login. Every other login error keeps the parser behavior.
  Source: `frontend/src/features/admin/utils/lockedAccount.ts`, `frontend/src/features/auth/components/LoginForm.tsx`, `frontend/src/app/(auth)/login/_mobile/MobileLoginScreen.tsx`

## Auth, tokens, cookies

- Login stores `access_token` and `refresh_token` in `localStorage` (`setStoredTokens`) and also relies on cookies (`credentials: "include"`).
  Source: `frontend/src/lib/apiClient.ts`, `frontend/src/features/auth/api/auth.ts`
- On 401 (except auth endpoints or `skipAuthRefresh`), `apiFetch` runs one shared refresh (`refreshSessionOnce`), retries once, and on failure redirects to `/login`.
  Source: `frontend/src/lib/apiClient.ts`
- Auth endpoints (`login`, `register`, refresh, `logout`) use raw `fetch` inside the auth module, not `apiFetch`.
  Source: `frontend/src/features/auth/api/auth.ts`
- `LoginResponse` in `features/auth/types/auth.ts` and `UserProfile` in `features/user/api/userApi.ts` carry `isAdmin`. Login and `RootAuthGate` send `isAdmin` sessions to `/admin`; the dashboard layout sends an admin profile to `/admin`; `useAdminGuard` and the dashboard layout use the profile flag.
  Source: `frontend/src/features/auth/types/auth.ts`, `frontend/src/features/user/api/userApi.ts`, `frontend/src/features/admin/hooks/useAdminGuard.ts`

## State

- No Redux, Zustand, SWR or React Query. State is local `useState` in components, feature hooks that wrap API calls, and three React contexts.
  Source: `frontend/package.json`
- Data hooks hold `data`, `isLoading` and `refetch`, and refetch on demand.
  Source: `frontend/src/features/wallet/hooks/useWallets.ts`, `frontend/src/features/debt/hooks/useDebtPartners.ts`
- Admin accounts data: `useAdminUsers(search, status)` loads `GET /api/admin/users`, keeps `data`, `isLoading` and `error`, and polls every 15 seconds while `document.visibilityState` is `"visible"`. A poll is silent (it keeps the list and does not set loading) and stops while the tab is hidden; becoming visible triggers one silent poll and restarts the timer. `useAdminActivity` loads `GET /api/admin/activity` with `take=20`, appends pages using the last item's `createdAt` as `before`, deduplicates by id, and exposes `hasMore`, `isLoadingMore` and `loadMoreError`. `useDebouncedValue(value, 300)` delays both search fields. `useAdminGuard` calls `getProfile()`: `isAdmin` true allows, false replaces `/dashboard`, a failure replaces `/login`. After lock or unlock `AdminUsersView` calls the hook's silent refresh.
  Source: `frontend/src/features/admin/hooks/useAdminUsers.ts`, `useAdminActivity.ts`, `useDebouncedValue.ts`, `useAdminGuard.ts`, `frontend/src/features/admin/components/AdminUsersView.tsx`
- Presence: `usePresence()` is called once by the dashboard layout. It maps `usePathname()` with `presencePageForPath` to one of `home, quick, history, wallets, partners, transfers, profile, help, other`, sends `POST /api/presence` with `{ page }` on page change and every 60 seconds while the document is visible, and stops while hidden. Becoming visible triggers one send and restarts the timer. Failures are caught silently. `sendPresence` uses `apiFetch`.
  Source: `frontend/src/features/presence/hooks/usePresence.ts`, `frontend/src/features/presence/utils/mapPage.ts`, `frontend/src/features/presence/api/presence.ts`
- Spending group hooks: `useSpendingGroups` loads `GET /api/spendinggroups` and registers with a module-level listener set; `triggerSpendingGroupsRefresh()` makes every open consumer reload after a create or edit. `findGroup` and `suggestedGroups` read the `bigGroups` and `suggestedGroupIds` data. `useSpendingByGroup(month)` loads `GET /api/transactions/spending-stats/by-group?month=...` and reloads when `subscribeToHistoryRefresh` fires. `GroupStats` owns the selected `YYYY-MM` month using `currentMonth()` and `shiftMonth()` from `features/spending-groups/utils/month.ts` (UTC+7). `SpendingGroupPicker` fetches the group list only while open and renders the list, create and edit forms inside a portal `Dialog` on web or a `BottomSheet` on mobile. `TransactionGroupTag` shows the group name or the wallet adjustment label on history rows.
  Source: `frontend/src/features/spending-groups/hooks/useSpendingGroups.ts`, `useSpendingByGroup.ts`, `frontend/src/features/spending-groups/components/GroupStats.tsx`, `SpendingGroupPicker.tsx`, `TransactionGroupTag.tsx`
- History group controls: `useTransactionGroup(transaction, onUpdated)` calls `changeTransactionGroup` or `setTransactionAdjustment`, then reloads `getHistoryItem` and triggers history and wallet refresh. `canChangeGroup` allows rows with `amount < 0`, no `transferId` and `isBalanceAdjustment` false. `canMarkAdjustment` allows rows with no `partnerId` and no `transferId`. The desktop `GroupCard` and mobile `MobileGroupRows` show these controls even in a locked month and hide the group control for an adjustment row. The desktop `HistoryPageContainer` uses `Tabs` and the mobile `MobileHistoryScreen` uses `MobileChips` for the local `day` and `group` view state; the group view renders `GroupStats`.
  Source: `frontend/src/features/history/hooks/useTransactionGroup.ts`, `frontend/src/features/history/components/TransactionDetail/GroupCard.tsx`, `frontend/src/app/(dashboard)/history/_mobile/MobileGroupRows.tsx`, `frontend/src/features/history/components/HistoryPageContainer.tsx`, `frontend/src/app/(dashboard)/history/_mobile/MobileHistoryScreen.tsx`
- Wallet balance adjustment: `useAdjustBalance(wallet, format, onClose)` masks the signed amount input with `maskSignedAmount`, computes the difference against `wallet.balance` for the preview pill, and calls `adjustWalletBalance(wallet.id, actual)` from `features/spending-groups/api/spendingGroups.ts` (`POST /api/wallets/{id}/adjust-balance`). On success it triggers wallet and history refresh and toasts `t.spendingGroups.walletAdjust.done`. It is mounted only while the web `AdjustBalanceDialog` or mobile `MobileAdjustBalanceSheet` is open.
  Source: `frontend/src/features/wallet/hooks/useAdjustBalance.ts`, `frontend/src/features/wallet/components/AdjustBalanceDialog.tsx`, `frontend/src/app/(dashboard)/wallets/_mobile/MobileAdjustBalanceSheet.tsx`
- Contexts: `LanguageContext`, `PrivacyContext` (`usePrivacy`, amount hiding), and `MobileChromeContext` (`useMobileHeader`, `useMobileChrome`, `useMobileHeaderValue`). `MobileChromeProvider` in the dashboard layout holds the mobile top-bar config, the quick entry request (`QuickEntryRequest`), and the more-sheet open state; three separate contexts keep a screen that registers a header from re-rendering on chrome changes. `useMobileHeader` sets `{ title, backHref?, action? }` for `MobileTopBar`; `useMobileChrome` exposes `quickEntry`, `openQuickEntry`, `closeQuickEntry`, `moreOpen`, and `setMoreOpen`, and `openQuickEntry` closes the more sheet.
  Source: `frontend/src/context/MobileChromeContext.tsx`, `frontend/src/app/(dashboard)/_mobile/MobileTopBar.tsx`
- Quick entry defaults live in `localStorage`: `defaultWalletId` and `defaultPartnerId`, plus `ma6.recentWalletIds` and `ma6.recentPartnerIds` (at most 3 each, most recent first). `readQuickEntryDefaults` and `resolveDefaultId` fall back from the stored default to the first recent id to the first eligible item; stale ids are skipped, and a save records the wallet and partner with `pushRecentWallet` and `pushRecentPartner`. Quick entry state also holds `groupId`; `showsGroupField` is true for spend mode and for a debt split the user paid, and `buildQuickEntryRequest` adds `spendingGroupId` to adjustment and quick-deduct bodies.
  Source: `frontend/src/app/(dashboard)/_mobile/quick-entry/quickEntryDefaults.ts`, `useQuickEntrySave.ts`, `frontend/src/features/transaction/model/quickEntry.ts`
- Sheets are lazy-mounted so closed sheets hold no fetches: `BottomSheet` unmounts its content after the exit animation, and `QuickEntrySheet` returns `null` until a request and unmounts its body 400 ms after closing, so `useWallets` and `useDebtPartners` run only while the quick entry sheet is open. `SpendingGroupPicker` also mounts its data body only while open.
  Source: `frontend/src/components/mobile/BottomSheet.tsx`, `frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntrySheet.tsx`, `frontend/src/features/spending-groups/components/SpendingGroupPicker.tsx`
- Cross-component refresh uses window events and exported listeners: the dashboard layout listens for `profileUpdated` to update the sidebar name, `PrivacyContext` dispatches `privacy-change`, and `triggerWalletsRefresh`, `triggerDebtPartnersRefresh`, `triggerHistoryRefresh` and `triggerSpendingGroupsRefresh` notify feature hooks. `subscribeToHistoryRefresh` drives `GroupStats` and transaction group updates.
  Source: `frontend/src/app/(dashboard)/layout.tsx`, `frontend/src/context/PrivacyContext.tsx`, `frontend/src/features/spending-groups/hooks/useSpendingGroups.ts`, `useSpendingByGroup.ts`
- Filter state of the history page is kept by a dedicated hook.
  Source: `frontend/src/features/history/hooks/useHistoryQueryState.ts`

## Forms

- Forms use React Hook Form with Zod (`@hookform/resolvers`) and the `form` primitive from `components/ui`.
  Source: `frontend/src/features/wallet/components/WalletForm.tsx`, `frontend/src/features/transfers/components/TransferForm.tsx`, `frontend/src/features/auth/components/LoginForm.tsx`, `frontend/src/features/debt/components/DebtPartnerForm.tsx`
- Spending group fields use `SpendingGroupField` chips and the shared `SpendingGroupPicker` in `QuickDebtForm` (when `PayerMode.ToiTra`), `AdjustmentForm` (when direction is `Debit`) and the mobile quick entry form. The balance adjustment dialog and sheet use their own numeric input with the diff preview from `useAdjustBalance`.
  Source: `frontend/src/features/spending-groups/components/SpendingGroupField.tsx`, `frontend/src/features/transaction/components/QuickDebtForm.tsx`, `AdjustmentForm.tsx`, `frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntryForm.tsx`
- Numeric money input is handled by a shared helper.
  Source: `frontend/src/lib/utils/numericInput.ts`

## Known gaps

- There is no shared cache, so pages refetch on mount and each hook repeats its own loading and error handling. Admin polling uses its own 15-second interval inside `useAdminUsers`.
- `getAuthHeaders` in `apiClient.ts` is marked deprecated but still exported; auth module duplicates the `API_URL` constant.
