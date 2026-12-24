# Phase 03: Mobile shell (header, bottom nav, more sheet, chrome context)

## Overview
- Worker: **omp**. Effort 3h. Depends 01, 02. First user-visible value: new nav below md.
- Before starting: cc has taken desktop baseline screenshots (phase-14 list).

## Read first
`docs/systemmd/frontend/02-layout-and-navigation.md`, `frontend/src/app/(dashboard)/layout.tsx` (header lines ~323-341, old mobile nav + more sheet ~344-506, `isMoreOpen` effect ~218-228, `PrivacyQuickToggle` ~49-100), `frontend/src/context/PrivacyContext.tsx`, `frontend/src/app/layout.tsx`, mockup `index.html` header/nav/`#s-menu`, `app.js` `draw()`.
GitNexus: `impact({target: "DashboardLayoutContent", direction: "upstream"})`, same for `PrivacyQuickToggle`. Report risk.

## Owned files
- Create `frontend/src/context/MobileChromeContext.tsx`: provider + hooks.
  - Header config: `useMobileHeader({ title, backHref?, action?: { icon, label, onPress } })` (set in effect, reset on unmount). Default title when no screen registered: from pathname via `t.mobile.shell.*`.
  - Quick entry request: `type QuickEntryRequest = { mode: "out" | "in" | "debt" | "move" | "repay"; walletId?: string; partnerId?: string; amount?: number }`; `openQuickEntry(req)`, `closeQuickEntry()`, `quickEntry: QuickEntryRequest | null`. Plain data only, no feature imports (shared folder rule).
- Create `frontend/src/app/(dashboard)/_mobile/MobileTopBar.tsx` (sticky top, `md:hidden`, uses `MobileHeaderBar`; eye: tap = `toggleHideAmount`, press-and-hold while hidden = `setTempShow(true)` until release; back = `router.back()` with fallback `backHref`).
- Create `frontend/src/app/(dashboard)/_mobile/MobileBottomNav.tsx` (fixed bottom, `md:hidden`, 5 slots, white, top border `paper-line`, safe-area padding, active = `amber-ink`; centre raised 56px yellow circle). Centre button in this phase: `Link` to `/quick-deduct` (old behaviour) until phase-05 switches it to `openQuickEntry({ mode: "out" })`. "More" active when route is history, profile, help.
- Create `frontend/src/app/(dashboard)/_mobile/MobileMoreSheet.tsx` (BottomSheet; rows Lịch sử, Chuyển tiền, Cài đặt, Hướng dẫn; Chuyển tiền: `Link /transfer` now, `openQuickEntry({ mode: "move" })` from phase-05).
- Modify `frontend/src/app/(dashboard)/layout.tsx`:
  1. Wrap content in `MobileChromeProvider` (inside `PrivacyProvider`).
  2. DESKTOP IMPACT (neutral): header `className` `flex` -> `hidden md:flex`; delete the `flex md:hidden` logo div (mobile only).
  3. Insert `<MobileTopBar />` before `<main>`.
  4. `main` classes `p-4 pb-28 md:p-6 md:pb-6` -> `px-4 pt-1 pb-[calc(96px+env(safe-area-inset-bottom))] md:p-6 md:pb-6` (md values unchanged).
  5. Delete old mobile `<nav>`, backdrop, more sheet, `isMoreOpen` state and effect, now-unused imports. Insert `<MobileBottomNav />` and `<MobileMoreSheet />`. File shrinks ~150 lines.
- Modify `frontend/src/app/layout.tsx`: add `export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#FFFBEB" }` (Q1; if user says no, skip and keep safe-area fallbacks `env(..., 0px)`).

## i18n keys used
`t.mobile.shell.*`, `t.mobile.common.back`, `t.mobile.common.dragToClose`.

## Data flow
Route -> `MobileTopBar` reads header config from context (screen sets it) -> renders title/back/action. Bottom nav -> `Link` navigation or `openQuickEntry` -> context state -> sheet (phase-05) reads it.

## Acceptance criteria
- At 375px: new header + 5-slot nav match mockup; more sheet opens, drag down closes, Esc closes, focus trapped.
- At 1280px and 768px: pixel-identical to baseline (header, sidebar, main).
- No body scroll lock leaks; no horizontal scroll at 375.
- `layout.tsx` smaller than before.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/layout.tsx" "src/app/(dashboard)/_mobile" src/context/MobileChromeContext.tsx src/app/layout.tsx`

## Risks
- High: layout edit touches every dashboard page. Mitigation: only class changes at md+, baseline compare. Rollback: revert `layout.tsx` and root `layout.tsx` (old nav returns), new files unused.
- `PrivacyQuickToggle` stays desktop-only inside the now `hidden md:flex` header.
