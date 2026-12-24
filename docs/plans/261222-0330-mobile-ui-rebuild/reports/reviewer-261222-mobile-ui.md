# Review: mobile UI rebuild (uncommitted, feat/mobile-ui-redesign)

Scope: all modified + untracked files under `frontend/src` (19 modified, ~90 new). Read-only review.
Focus: payloads/money, parity, desktop regressions, hydration. tsc/build/eslint already green (not redone).

## Verdict

Payload work is solid. Every write path (adjustment, quick deduct, repay, transfer, wallet CRUD, partner CRUD, tx edit/debt/delete, profile, password, limit, reminders, sign-out) calls the same service with the same shape as desktop, and refresh broadcast matches (or exceeds) desktop. Desktop md+ diff is clean.
1 High bug (hydration redirect), 3 Medium, few Low.

---

## HIGH

### H1. `/partners/[id]` hard load on phone redirects to `/partners`
`app/(dashboard)/partners/[id]/page.tsx:9-18` + `components/mobile/ResponsiveSwitch.tsx:15-21` + `hooks/useIsMobile.ts:37-42`

Hydration uses server snapshot `false`, so on a phone the desktop tree (`DesktopRedirect`) mounts and commits first. Passive effects run child-first: `DesktopRedirect`'s `useEffect` calls `router.replace("/partners")` before ResponsiveSwitch's store subscription even notices the snapshot changed. Navigation is already queued when the tree switches to mobile.
Scenario: open `/partners/abc` on a phone from refresh, PWA relaunch, a shared link, or a future push deep link. You land on the partners list. Client-side nav from the list works, which is why QA misses it.
Plan phase-02 accepted "one wasted fetch set per hard reload". It did not account for desktop bodies with side-effect effects. This page is the only one with a redirect today. Future desktop bodies with redirects or writes in effects will hit the same trap.
Fix (pick one):
- Make the desktop branch inert until the breakpoint is known:
  ```tsx
  function DesktopRedirect() {
    const router = useRouter();
    useEffect(() => {
      if (!window.matchMedia("(min-width: 768px)").matches) return;
      router.replace("/partners");
    }, [router]);
    return null;
  }
  ```
- Or add a `useHydrated()` flag to ResponsiveSwitch and render nothing (or a neutral shell) until mounted on the client. This fixes the wasted desktop fetch set on every mobile hard load too, but it costs desktop first paint, so the local fix is preferred.

## MEDIUM

### M1. Repay "they pay": UI shows `+amount` but the wallet does not change
`features/transaction/model/quickEntry.ts:106-110` (`amountSign`), used by `QuickEntryForm.tsx:33`

For repay with `partnerBalance > 0`, the payload is `PayerMode.PartnerTra`. This matches desktop and is correct. But the backend `TransactionLedger.WalletDelta(PartnerTra) = 0`, so the wallet is unchanged and only the partner balance drops. The sheet renders green `+50,000 đ` and shows a wallet row, which implies money enters that wallet. After save, the history row (`mobileHistoryKind.ts:58-59`, `isWalletUnchanged`) shows no sign. The UI contradicts itself, and the user may think the wallet was credited.
Fix: in `amountSign`, return `undefined` for `mode === "repay" && partnerBalance > 0`, the same as debt+PartnerTra. Optionally show a hint that the wallet is unchanged. The payload stays as is.

### M2. Debt mode allows `debtAmount = 0`, which records a meaningless or no-op transaction
`quickEntry.ts:123-125` (validate), `:145-151` (build)

With custom split and 0 entered, validation passes:
- "Họ trả" + 0: `PartnerTra`, walletDelta 0, partnerDelta 0. A transaction with zero effect is stored and appears in history as a "debt".
- "Tôi trả" + 0: a plain expense tagged with the partner and payerMode. History classifies it as `debt` (`getMobileHistoryKind` checks `payerMode && partnerId`).

Desktop sends `debtAmount: undefined` when 0 (`QuickDebtForm.tsx:138-147`).
Fix: add `if (mode === "debt" && debtOf(state) <= 0) return "debtZero";` with an i18n hint. Alternatively, map 0 to an `out` adjustment.

### M3. Swap button uses raw state, not resolved state: the source wallet is lost (or a stale id is sent)
`app/(dashboard)/_mobile/quick-entry/QuickEntrySheet.tsx:186`

The displayed `walletId` is `resolveDefaultId(raw.walletId, recent, children)` (lines 67-73), but swap does `{ walletId: s.toWalletId, toWalletId: s.walletId }` on raw state.
- No stored default (raw.walletId `""`). The From row shows the first child. User picks To = B, then swaps. From becomes B and To becomes empty, so the shown source is dropped.
- Stored default was deleted (stale id). After swap, `toWalletId` is that stale id. `validateQuickEntry` only checks `!toWalletId` and equality, so Save is enabled and POST `/api/transfers` fails with a server error.

Fix: swap with the resolved values, e.g. `onSwap={() => setState(s => ({ ...s, walletId: state.toWalletId, toWalletId: state.walletId }))}`. Also validate `toWalletId` exists in `children` (return `noToWallet` otherwise).

## LOW

- L1. Privacy leak: the debt split row prints the raw amount even when amounts are hidden. `QuickEntryRows.tsx:102` (`debtOf(state).toLocaleString`) and `QuickEntrySplitPanel.tsx:24` bypass `fmt`/mask. The repay sheet also prefills BigAmount with |partner balance| unmasked. Amounts are treated as sensitive in this project, so route these through `fmt`/`useMobileAmount`.
- L2. Duplicate partner fetches: `useDebtPartners()` fetches on mount and on every `triggerDebtPartnersRefresh`. Partner detail mounts 3 instances (`useMobilePartnerDetail.ts:43`, `MobilePartnerFormSheet.tsx:28`, `MobilePartnerDeleteConfirm.tsx:19`), plus the QuickEntrySheet one while open. The list screen mounts 2. One save from partner detail gives about 4-5 GET `/debt-partners`, plus 2 history fetches: the `tick` and the `balance` dep in `useMobilePartnerDetail.ts:113`. Fix: pass `createPartner/updatePartner/removePartner` down from the screen's single hook instance, and drop `balance` from the history effect deps.
- L3. Wrong copy: the history "load more" button shows "saving" while loading (`history/_mobile/MobileHistoryScreen.tsx:68`). Use a loading string.
- L4. No explanation when Save is disabled: there is no hint for `noWallet`/`noPartner` (`QuickEntrySheet.tsx:86-91`). A user with zero child wallets sees a disabled button with no reason. The wallet row says "choose wallet", which partly covers it.
- L5. Transfer amount is not checked against the source balance (`quickEntry.ts:119-122`). Desktop zod blocks `amount > sourceBalance` inline. Mobile relies on the backend validator (`CreateTransferValidator.cs:42`). The result is safe, but the error is an English server toast. Optional `insufficient` hint.
- L6. `MobileTopBar.tsx:180` `goBack`: if `history.length > 1` it calls `router.back()`, even when the previous entry is an external site. Minor.
- L7. Debt mode auto-selects the default, then recent, then first partner (`resolveDefaultId`). It is visible in the row, but a fast user may book a debt to `partners[0]`. Consider requiring an explicit pick when no default or recent exists.

---

## Checked and fine

Money/payloads:
- out/in -> `createCashAdjustment` Debit/Credit via `useCashAdjustmentSubmit` (same hook as desktop AdjustmentForm).
- debt -> quick deduct `ToiTra`/`PartnerTra` + partnerId + debtAmount. Backend enforces debt <= total, and mobile also blocks it.
- repay payload is byte-identical to `PartnerRepaymentDialog`: payer by balance sign, `total = debtAmount = amount`, `withRepayMarker(memo)`. `overOutstanding` blocks over-repay, including balance 0.
- transfer -> `createTransfer` + `notifyTransactionSubmitSuccess` (broader refresh than desktop, good).
- Wallet pickers only offer child wallets, same as desktop `WalletSelect`. Wallet action sheet opens only for child wallets.
- Wallet create/update/delete use the same hooks. Group change is equivalent to desktop Attach/Detach (`updateWallet parentWalletId`). Delete is blocked when the wallet has children, as on desktop.
- Partner create/update sends `{name, balance}` with the same sign convention as `HybridBalanceInput`. Desktop name/money dialogs also always send balance.
- Tx edit/debt/delete: `useMobileTransaction` mirrors `TransactionDetailPage` (same payload, same lock-like handling and reload).
- Profile, password, daily limit, reminders, push, and sign-out (`logout()` then `replace("/login")`) match desktop.
- Home totals use the desktop formulas exactly.

Auth:
- login/register use the same zod schema, API, toast, and redirect. Field errors map the same way.
- forgot/reset use the same API. Reset keeps the 2.5s redirect, and its invalid-token state matches.
- No token handling changed.

Desktop md+:
- Page wrappers only rename the body and add the switch. `hidden md:contents` adds no box.
- The auth layout classes are 1:1 md-prefixed equivalents (inline bg/border moved to arbitrary classes).
- In the dashboard layout, header `hidden md:flex` is equal at md+. In `main`, `md:p-6 md:pb-6` overrides the new base padding.
- Old mobile nav and sheet removed. Mobile chrome is `md:hidden`, and sheets render nothing while closed.
- The cloned `hideAmount/tempShow` props were never consumed by pages (they use `usePrivacy`).
- globals.css is additive (tokens and keyframes only). The `viewport` export is harmless on desktop.

Hydration/SSR:
- `useSyncExternalStore` with server snapshot `false` gives no mismatch.
- localStorage is read only in effects, lazy initializers after open, or handlers.
- `usePhysicalKeypad` ignores inputs. No effect loops found. Header config is memoized everywhere.

Copy:
- No hardcoded UI strings beyond the "M" logo glyph.
- No em/en dashes in new copy or i18n additions.
- No raw IDs rendered.

## Unresolved questions

1. Repay when they owe me: is "wallet unchanged" (PartnerTra walletDelta 0) the intended business rule? If the received cash should land in the wallet, desktop and mobile share a ledger bug. That belongs in a separate backend issue, not this PR.
2. Should a desktop body ever be allowed side-effect effects under ResponsiveSwitch? If not, document the rule in `docs/systemmd/frontend/07-coding-rules.md`.
