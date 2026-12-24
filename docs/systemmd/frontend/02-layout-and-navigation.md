# Frontend: layout and navigation

## Dashboard shell

- `(dashboard)/layout.tsx` renders a fixed left sidebar (225px, visible from `md` up) and the main content area. It also mounts `PrivacyProvider` and a `Toaster`.
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- Sidebar items come from the `navItems` array (dashboard, quick-deduct, wallets, history, partners, transfer, help, profile). Add a page to navigation by editing that array and `navTextMap`/`t.nav` labels.
  Source: `frontend/src/app/(dashboard)/layout.tsx`
- Active link is decided by `isActive(pathname, ...)`.
  Source: `frontend/src/app/(dashboard)/layout.tsx`

## Mobile navigation

- Below `md` the sidebar is hidden and the mobile shell renders: `MobileTopBar` shows the page title and optional back and action controls registered through `useMobileHeader`, plus the privacy eye toggle.
  Source: `frontend/src/app/(dashboard)/_mobile/MobileTopBar.tsx`, `frontend/src/context/MobileChromeContext.tsx`
- `MobileBottomNav` is a 5-slot bottom bar: overview, wallets, a raised centre quick entry button, history, and more. The centre button opens the quick entry sheet in spend mode.
  Source: `frontend/src/app/(dashboard)/_mobile/MobileBottomNav.tsx`
- The more sheet has partners, transfer, settings, and help rows. Transfer opens the quick entry sheet in move mode; partners, settings, and help navigate to their routes.
  Source: `frontend/src/app/(dashboard)/_mobile/MobileMoreSheet.tsx`
- On mobile, `/quick-deduct` and `/transfer` open the quick entry sheet with the matching mode and replace the route with `/dashboard`.
  Source: `frontend/src/app/(dashboard)/_mobile/quick-entry/MobileQuickRouteRedirect.tsx`
- Privacy flags `hideAmount` and `tempShow` from `usePrivacy()` are injected into page children via `cloneElement`.
  Source: `frontend/src/context/PrivacyContext.tsx`
- `ResponsiveSwitch` splits page bodies: the server and first client render use the desktop tree, and the mobile tree takes over after hydration. On a phone hard load `ResponsiveSwitch` mounts the desktop tree first during hydration. Effects in desktop bodies with side effects (redirects, writes, toasts) must check `window.matchMedia('(min-width: 768px)').matches` first, as `DesktopRedirect` does in `frontend/src/app/(dashboard)/partners/[id]/page.tsx`.
  Source: `frontend/src/components/mobile/ResponsiveSwitch.tsx`, `frontend/src/app/(dashboard)/partners/[id]/page.tsx`

## Routes

- `(auth)`: `/login`, `/register`, `/forgot-password`, `/reset-password`. On desktop the shared layout shows the logo and a centred card. Below `md`, the desktop brand header and card chrome are hidden and each page renders a route-private `_mobile` screen through `ResponsiveSwitch`: `MobileLoginScreen`, `MobileRegisterScreen`, `MobileForgotScreen`, and `MobileResetScreen` (the reset screen renders inside `<Suspense>` because it reads the `token` query parameter).
  Source: `frontend/src/app/(auth)/layout.tsx`, `frontend/src/app/(auth)/login/page.tsx`, `frontend/src/app/(auth)/reset-password/page.tsx`
- Mobile auth screens use `MobileAuthFrame` from `frontend/src/app/(auth)/_mobile/MobileAuthFrame.tsx`: a full-height form with an optional `MobileHeaderBar` back button, scrolling body, and sticky footer with safe-area padding. Login shows a brand block instead of a header; the other screens title themselves and link back to `/login`. Login and register reuse the desktop Zod schemas and map errors with `useMobileAuthForm` from `frontend/src/app/(auth)/_mobile/useMobileAuthForm.ts`; forgot and reset keep their own forms with the same API calls. The reset screen covers the missing-token, success and redirect states.
  Source: `frontend/src/app/(auth)/_mobile/MobileAuthFrame.tsx`, `frontend/src/app/(auth)/_mobile/useMobileAuthForm.ts`
- Public: `/` (landing).
  Source: `frontend/src/app/page.tsx`
- `(dashboard)`: `/dashboard`, `/quick-deduct`, `/wallets`, `/wallets/dashboard`, `/wallets/[id]`, `/history`, `/history/[id]`, `/partners`, `/partners/[id]`, `/transfer`, `/help`, `/profile`.
  Source: `frontend/src/app/(dashboard)/dashboard/page.tsx`, `frontend/src/app/(dashboard)/wallets/[id]/page.tsx`, `frontend/src/app/(dashboard)/history/[id]/page.tsx`
- `/partners/[id]` is mobile only: `PartnerDetailPage` renders `MobilePartnerDetailScreen` below `md`; on desktop `DesktopRedirect` replaces the route with `/partners`.
  Source: `frontend/src/app/(dashboard)/partners/[id]/page.tsx`, `frontend/src/app/(dashboard)/partners/_mobile/MobilePartnerDetailScreen.tsx`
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
