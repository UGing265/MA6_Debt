# Phase 05: Quick entry sheet UI (B2)

## Overview
- Worker: **omp**. Effort 5h. Depends 04. Delivers the main daily task on mobile.

## Read first
Mockup `index.html` `#s-quick` markup + CSS `/*B2*/` block, `app.js` `form()`, `splitView()`, `pick()`, `plist()`, `key()`, `save()`, `A.mode`, keydown handler. Phase-04 model API. `features/wallet/hooks/useWallets.ts`, `features/debt/hooks/useDebtPartners.ts`, `QuickDebt/WalletSelect.tsx` (selectable wallets rule).

## Owned files
Create in `frontend/src/app/(dashboard)/_mobile/quick-entry/`:
- `QuickEntrySheet.tsx`: reads `quickEntry` from `MobileChromeContext`; renders `BottomSheet`; mounts body ONLY while open (lazy: `useWallets`/`useDebtPartners` fetch on open, no duplicate fetch while closed); view state `entry | pickWallet | pickToWallet | pickPartner | split`.
- `QuickEntryForm.tsx`: mode cells, `BigAmount`, rows, memo input (`maxLength 300`, `enterKeyHint="done"`), hint (`role="status"`), `Keypad` (hidden while memo focused), Lưu button (disabled by `validateQuickEntry`, shows saving text).
- `QuickEntryModeCells.tsx`: two cells; unselected cell shows plain label; selected shows "Chi <swap> Thu" or "Tôi trả <swap> Họ trả" with current option bold and coloured (Chi red, Thu green, debt ink), swap icon, `motion-safe:animate-mobile-pop` on flip, `navigator.vibrate?.(10)`. Repay and move show a single title instead (`repayTheyPay`/`repayIPay`/`transferTitle`).
- `QuickEntryRows.tsx`: debt: Đối tác row (yellow 24px initial avatar + name), split row (label = Chia đôi / "{name} nợ hết" / Tôi nợ hết / Số khác, value = small "{name} nợ tôi" or "Tôi nợ {name}" + amount + " đ"), Ví row (wallet name only). Out/in: Ví row only. Repay: Ví row. Move: two wallet rows with balance on the right and an ADDED swap button between them.
- `QuickEntryPicker.tsx`: header back + title, `MobileSearchField` (accent-insensitive with `foldText`), partner list (balance state sub), wallet list: "Dùng gần đây" (recent ids, with parent name sub) when query empty, then sticky parent group headers with child rows (`slim`, selected highlighted, balance right). Selecting returns to entry.
- `QuickEntrySplitPanel.tsx`: "Chia thế nào?" with three options (sub lines show amounts); Chia đôi / Nợ hết select and return; Số khác shows debt `BigAmount size="md"` + own `Keypad` + Xong; first key overwrites prefilled value (`fresh`).
- `MobileQuickRouteRedirect.tsx`: on mount `openQuickEntry({ mode })` then `router.replace("/dashboard")`.

Modify:
- `frontend/src/app/(dashboard)/layout.tsx`: mount `<QuickEntrySheet />` next to `MobileMoreSheet`.
- `_mobile/MobileBottomNav.tsx`: centre button -> `openQuickEntry({ mode: "out" })`.
- `_mobile/MobileMoreSheet.tsx`: Chuyển tiền -> `openQuickEntry({ mode: "move" })`.
- `frontend/src/app/(dashboard)/quick-deduct/page.tsx` and `transfer/page.tsx`: rename current default export to `QuickDeductDesktopPage` / `TransferDesktopPage` (body unchanged), new default returns `<ResponsiveSwitch mobile={<MobileQuickRouteRedirect mode="out"|"move" />} desktop={<...DesktopPage />} />`. DESKTOP IMPACT: `hidden md:contents` wrapper only.

## Behaviour details
- Physical keyboard via `usePhysicalKeypad(open && (view === "entry" || split custom))`; digits go to memo when memo focused (hook ignores inputs).
- Privacy: entry amounts always shown (user is typing); balances in picker/rows respect `hideAmount`.
- After save: close sheet, toast (from hooks); quick-deduct `notification.message` shown as toast description (ADDED parity row).
- Default selection: `defaultWalletId`, `defaultPartnerId`, else first recent, else first eligible.
- Empty data: no wallets / no partners shows message rows `noWallets` / `noPartners`, Lưu disabled.
- Height: `max-height: 780px` compact rules from mockup (keys 38px, save 48px, amount 36px).

## i18n keys used
`t.mobile.quick.*`, `t.mobile.common.*`.

## Acceptance criteria
- Every row of the phase-04 test matrix produces the exact request in DevTools Network.
- Mockup look at 375x812 and 375x667; no horizontal scroll; keypad hides while memo focused.
- `/quick-deduct` and `/transfer` on mobile open the sheet over `/dashboard`; desktop pages pixel-identical.
- Each file < 200 lines.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/_mobile" "src/app/(dashboard)/layout.tsx" "src/app/(dashboard)/quick-deduct/page.tsx" "src/app/(dashboard)/transfer/page.tsx"`

## Risks
- iOS keyboard resizing the sheet (memo focus): keypad hides; sheet uses `dvh`. Test on Safari.
- Picker performance with 100+ wallets: plain list, no virtualization (YAGNI; 120-wallet mockup is fine).
- Rollback: revert the 5 modified files; sheet files unused.
