# Frontend: data fetching and state

## API client

- All authenticated calls go through `apiFetch(url, options)`. It prefixes the API base URL, adds `Content-Type` and `Authorization: Bearer` headers, and sends `credentials: "include"`.
  Source: `frontend/src/lib/apiClient.ts`
- Base URL comes from env var `NEXT_PUBLIC_API_URL`, read in `apiClient.ts` and `features/auth/api/auth.ts`; it is a build-time arg in the Docker build. Never hard-code hosts elsewhere.
  Source: `frontend/src/lib/apiClient.ts`, `frontend/Dockerfile`
- Each feature wraps endpoints in its own `api/` module and returns typed data; components never call `fetch` directly.
  Source: `frontend/src/features/push/api/pushApi.ts`, `frontend/src/features/user/api/userApi.ts`

## Errors

- After `apiFetch`, check `response.ok` and call `handleApiError(response)`; it throws the parsed JSON body, or `{ message }` when the body is not JSON.
  Source: `frontend/src/lib/apiClient.ts` (`handleApiError`)
- Form errors are mapped to general and per-field messages by the auth error parser.
  Source: `frontend/src/features/auth/utils/errorParser.ts`

## Auth, tokens, cookies

- Login stores `access_token` and `refresh_token` in `localStorage` (`setStoredTokens`) and also relies on cookies (`credentials: "include"`).
  Source: `frontend/src/lib/apiClient.ts`, `frontend/src/features/auth/api/auth.ts`
- On 401 (except auth endpoints or `skipAuthRefresh`), `apiFetch` runs one shared refresh (`refreshSessionOnce`), retries once, and on failure redirects to `/login`.
  Source: `frontend/src/lib/apiClient.ts`
- Auth endpoints (`login`, `register`, refresh, `logout`) use raw `fetch` inside the auth module, not `apiFetch`.
  Source: `frontend/src/features/auth/api/auth.ts`

## State

- No Redux, Zustand, SWR or React Query. State is local `useState` in components, feature hooks that wrap API calls, and three React contexts.
  Source: `frontend/package.json`
- Data hooks hold `data`, `isLoading` and `refetch`, and refetch on demand.
  Source: `frontend/src/features/wallet/hooks/useWallets.ts`, `frontend/src/features/debt/hooks/useDebtPartners.ts`
- Contexts: `LanguageContext`, `PrivacyContext` (`usePrivacy`, amount hiding), and `MobileChromeContext` (`useMobileHeader`, `useMobileChrome`, `useMobileHeaderValue`). `MobileChromeProvider` in the dashboard layout holds the mobile top-bar config, the quick entry request (`QuickEntryRequest`), and the more-sheet open state; three separate contexts keep a screen that registers a header from re-rendering on chrome changes. `useMobileHeader` sets `{ title, backHref?, action? }` for `MobileTopBar`; `useMobileChrome` exposes `quickEntry`, `openQuickEntry`, `closeQuickEntry`, `moreOpen`, and `setMoreOpen`, and `openQuickEntry` closes the more sheet.
  Source: `frontend/src/context/MobileChromeContext.tsx`, `frontend/src/app/(dashboard)/_mobile/MobileTopBar.tsx`
- Quick entry defaults live in `localStorage`: `defaultWalletId` and `defaultPartnerId`, plus `ma6.recentWalletIds` and `ma6.recentPartnerIds` (at most 3 each, most recent first). `readQuickEntryDefaults` and `resolveDefaultId` fall back from the stored default to the first recent id to the first eligible item; stale ids are skipped, and a save records the wallet and partner with `pushRecentWallet` and `pushRecentPartner`.
  Source: `frontend/src/app/(dashboard)/_mobile/quick-entry/quickEntryDefaults.ts`, `frontend/src/app/(dashboard)/_mobile/quick-entry/useQuickEntrySave.ts`
- Sheets are lazy-mounted so closed sheets hold no fetches: `BottomSheet` unmounts its content after the exit animation, and `QuickEntrySheet` returns `null` until a request and unmounts its body 400 ms after closing, so `useWallets` and `useDebtPartners` run only while the quick entry sheet is open.
  Source: `frontend/src/components/mobile/BottomSheet.tsx`, `frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntrySheet.tsx`
- Cross-component refresh uses window events: the dashboard layout listens for `profileUpdated` to update the sidebar name, and `PrivacyContext` dispatches `privacy-change`.
  Source: `frontend/src/app/(dashboard)/layout.tsx`, `frontend/src/context/PrivacyContext.tsx`
- Filter state of the history page is kept by a dedicated hook.
  Source: `frontend/src/features/history/hooks/useHistoryQueryState.ts`

## Forms

- Forms use React Hook Form with Zod (`@hookform/resolvers`) and the `form` primitive from `components/ui`.
  Source: `frontend/src/features/wallet/components/WalletForm.tsx`, `frontend/src/features/transfers/components/TransferForm.tsx`, `frontend/src/features/auth/components/LoginForm.tsx`, `frontend/src/features/debt/components/DebtPartnerForm.tsx`
- Numeric money input is handled by a shared helper.
  Source: `frontend/src/lib/utils/numericInput.ts`

## Known gaps

- There is no shared cache, so pages refetch on mount and each hook repeats its own loading and error handling.
- `getAuthHeaders` in `apiClient.ts` is marked deprecated but still exported; auth module duplicates the `API_URL` constant.
