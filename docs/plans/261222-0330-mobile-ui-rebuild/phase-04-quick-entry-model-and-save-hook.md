# Phase 04: Quick entry model (pure) and save hook

## Overview
- Worker: **omp**. Effort 2.5h. Depends 03 (context types). Blocks 05.

## Read first
`frontend/src/features/transaction/types/transaction.ts` (PayerMode, AdjustmentDirection, requests), `hooks/useTransactionSubmit.ts` (`useQuickDeductSubmit`, `useCashAdjustmentSubmit`, `notifyTransactionSubmitSuccess`), `features/transfers/api/transfers.ts` (`createTransfer`), `features/debt/components/PartnerRepaymentDialog.tsx` lines 36-60 and 120-160 (repay payload), `features/history/utils/historyKind.ts` (`withRepayMarker`), `features/transaction/components/QuickDebtForm.tsx` (localStorage `defaultPartnerId`, `defaultWalletId`; notification message), `QuickDebt/WalletSelect.tsx` (which wallets are selectable), `docs/systemmd/backend/04-ledger-rules.md`, mockup `app.js` lines 110-173.

## Owned files
- Create `frontend/src/features/transaction/model/quickEntry.ts` (pure, no React):
  - `QuickEntryState { mode: "out"|"in"|"debt"|"move"|"repay"; amount; customDebt; focus: "amount"|"debt"; fresh; walletId; toWalletId; partnerId; iPaid: boolean; split: "half"|"all"|"custom"; memo }`
  - `createQuickEntryState(req, defaults)`; `flipCell(state, cell: "money"|"debt")` (mockup `A.mode`); `pressKey(state, key)` via `applyKeypadKey` (max 99,999,999,999, Q11); `chooseSplit(state, split)` (custom: prefill `customDebt = debtOf`, `fresh = true`, focus debt); `debtOf(state)` = half `Math.round(amount/2)` | all `amount` | custom `customDebt`.
  - `validateQuickEntry(state, ctx: { partnerBalance?: number })` returns `null | "amountZero" | "sameWallet" | "noToWallet" | "overOutstanding" | "debtOverTotal" | "noWallet" | "noPartner"` (component maps to `t.mobile.quick.hint*`).
  - `buildQuickEntryRequest(state, ctx)` returns a tagged union:
    - out: `{ kind: "adjustment", body: { walletId, direction: AdjustmentDirection.Debit, amount, note } }`
    - in: same with `Credit`
    - debt + iPaid: `{ kind: "quickDeduct", body: { walletId, partnerId, payerMode: PayerMode.ToiTra, total: amount, debtAmount: debtOf, note } }`
    - debt + they paid: same with `PayerMode.PartnerTra` (wallet delta 0)
    - move: `{ kind: "transfer", body: { fromWalletId, toWalletId, amount, note } }`
    - repay: `{ kind: "quickDeduct", body: { walletId, partnerId, payerMode: balance > 0 ? PartnerTra : ToiTra, total: amount, debtAmount: amount, note: withRepayMarker(memo) } }` (same as desktop dialog)
  - Imports only `../types/transaction`, `@/lib/utils/keypadValue`, `@/features/history/utils/historyKind` (existing edge transaction -> history).
- Create `frontend/src/app/(dashboard)/_mobile/quick-entry/useQuickEntrySave.ts` (route-private so it may compose transaction + transfers + wallet + debt without new feature edges): calls `useCashAdjustmentSubmit`, `useQuickDeductSubmit` (they toast + refresh), or `createTransfer` then `notifyTransactionSubmitSuccess()` + success toast `t.mobile.quick.transferSaved`. Returns `{ save(request), isSaving }`; on quick-deduct success returns `notification?.message` for the sheet to show as toast description. Updates localStorage recents (`ma6.recentWalletIds`, `ma6.recentPartnerIds`, max 3, new keys, ids only).
- Create `frontend/src/app/(dashboard)/_mobile/quick-entry/quickEntryDefaults.ts`: read `defaultWalletId`, `defaultPartnerId`, recents from localStorage (guard `typeof window`).

## Test matrix (manual, no runner; omp checks via temporary console in dev, removed before handoff)
| Case | Expected request |
|---|---|
| Chi 50,000 | POST `/api/transactions/adjustment` direction 1 amount 50000 |
| Thu 50,000 | direction 0 |
| Có nợ Tôi trả 180,000 half | quick-deduct payerMode 0 total 180000 debtAmount 90000 |
| Có nợ Họ trả all 120,000 | payerMode 1 debtAmount 120000 |
| half of 15,001 | debtAmount 7501 |
| custom 130,000 of 100,000 | blocked, `debtOverTotal` |
| move same wallet | blocked `sameWallet` |
| repay 100,000, balance +80,000 | blocked `overOutstanding` |
| repay 50,000, balance +80,000 | quick-deduct PartnerTra total=debt=50000 note `[repay] ...` |

## Acceptance criteria
- Model has zero React imports, < 200 lines; hook < 200 lines.
- `debtAmount <= total` always enforced before request.
- No backend or existing hook change.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint src/features/transaction/model/quickEntry.ts "src/app/(dashboard)/_mobile/quick-entry"`

## Risks
Wrong payer mode for repay (mirrors desktop dialog, cross-check). Rollback: delete files.
