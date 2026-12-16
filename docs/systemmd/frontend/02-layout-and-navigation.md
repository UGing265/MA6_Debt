# Frontend: layout and navigation

## Dashboard shell

- `(dashboard)/layout.tsx` renders a fixed left sidebar (225px, visible from `md` up) and the main content area. It also mounts `PrivacyProvider` and a `Toaster`.
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- Sidebar items come from the `navItems` array (dashboard, quick-deduct, wallets, history, partners, transfer, help, profile). Add a page to navigation by editing that array and `navTextMap`/`t.nav` labels.
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- Active link is decided by `isActive(pathname, ...)`.
  Source: `frontend/src/app/(dashboard)/layout.tsx`

## Mobile navigation

- Below `md` the sidebar is hidden and a floating bottom bar shows: dashboard, wallets, quick-deduct (raised centre button), partners, and "more".
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- "More" opens a bottom sheet with transfer, history, help, profile. Body scroll is locked while it is open.
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- Privacy flags `hideAmount` and `tempShow` from `usePrivacy()` are injected into page children via `cloneElement`.
  Source: `frontend/src/context/PrivacyContext.tsx`

## Routes

- `(auth)`: `/login`, `/register`, `/forgot-password`, `/reset-password`. Shared layout shows the logo and a centred card.
  Source: `frontend/src/app/(auth)/layout.tsx`, `frontend/src/app/(auth)/login/page.tsx`
- Public: `/` (landing).
  Source: `frontend/src/app/page.tsx`
- `(dashboard)`: `/dashboard`, `/quick-deduct`, `/wallets`, `/wallets/dashboard`, `/wallets/[id]`, `/history`, `/history/[id]`, `/partners`, `/transfer`, `/help`, `/profile`.
  Source: `frontend/src/app/(dashboard)/dashboard/page.tsx`, `frontend/src/app/(dashboard)/wallets/[id]/page.tsx`, `frontend/src/app/(dashboard)/history/[id]/page.tsx`
- `(dashboard)/page.tsx` redirects to `/dashboard`.
  Source: `frontend/src/app/(dashboard)/page.tsx`
- `/wallet` renders a wallet list; `/workspace` is a placeholder page with tab cards (not in `navItems`).
  Source: `frontend/src/app/(dashboard)/wallet/page.tsx`, `frontend/src/app/(dashboard)/workspace/page.tsx`

## Auth guard

- There is no `middleware.ts` or `proxy.ts`. Guarding is client-side only.
- Landing page: `RootAuthGate` calls `refreshSession()`; success redirects to `/dashboard`, failure shows the landing page.
  Source: `frontend/src/features/auth/components/RootAuthGate.tsx`
- Dashboard: every 60 seconds (`SESSION_REFRESH_INTERVAL_MS`) the layout calls `getProfile()`; on failure it calls `logout()` and `router.replace("/login")`. The sidebar sign-out does the same.
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- Any API call that gets 401 tries one token refresh, then redirects to `/login`.
  Source: `frontend/src/lib/apiClient.ts` (`apiFetch`, `redirectToLogin`)

## Known gaps

- Dashboard pages are not blocked before render: an expired session is only noticed by the first 401 or the next 60-second check.
- The root layout sets `<html lang="en">` while the default UI locale is `vi`.
