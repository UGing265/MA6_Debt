# Phase 10: History list, transaction detail, edit and debt-info sheets

## Overview
- Worker: **omp**. Effort 5h. Depends 07 (row components, may extend them: same worker, sequential).

## Read first
`frontend/src/features/history/components/HistoryPageContainer.tsx`, `HistoryFilters.tsx` (tags + help), `HistoryList.tsx` (sort, paging), `HistoryRow.tsx`, `TransactionDetailPage.tsx` and `TransactionDetail/*` (AmountCard, DebtDialog, DebtInfoCard, EditTransactionDialog, DeleteTransactionDialog, NoteCard, TransferDetailsCard, WalletInfoCard, TransactionHeader), `hooks/useHistoryQueryState.ts`, `api/history.ts` (`getHistory`, `getHistoryItem`, `updateHistoryNote` and date update, `updateTransactionDebt`, `deleteHistoryItem`), mockup `app.js` `pages.history`, `pages.tx`, `A.askdel`, `missing-screens.html` "Sửa giao dịch". Parity rows "History".

## Owned files
Create in `frontend/src/app/(dashboard)/history/_mobile/`:
- `MobileHistoryScreen.tsx`: header Lịch sử; search (server `search`, debounced 300 ms); chips row: mockup kinds (Tất cả, Chi, Nhận, Có nợ, Trả nợ, Chuyển tiền) + ADDED tags (Hóa đơn, Tiêu dùng, Lương) + ADDED "?" help chip (action sheet with `t.history.page.tagHelp.*`) + ADDED "Ví" chip (wallet picker, reuse quick-entry picker pattern; sends `walletId`) + ADDED sort chip (newest/oldest); day groups; "Xem thêm" + "x / y giao dịch".
- `useMobileHistoryList.ts`: accumulates pages (`pageSize 20`) from `getHistory({ search, walletId, page })`; kind/tag chips filter client-side (kind via `getMobileHistoryKind`, tag via `getHistoryKindTag`); when a chip filter leaves < 10 visible rows and more pages exist, auto-load next page (cap 5 pages per chip change) (Q10); sort applied like desktop `HistoryList`. Filter state in component state (no URL sync on mobile; desktop URL hook untouched).
- `MobileTransactionDetailScreen.tsx`: header Giao dịch, back `/history`; center title + big signed amount (mockup); ADDED lock line when `isLocked`; info group rows: Loại, Ngày, ADDED Tạo lúc, Ví (wallet, parent) or Từ ví/Đến ví, Đối tác, Ai trả?, ADDED Tổng, Số nợ, ADDED Ghi chú; buttons Sửa / Xóa (mockup, disabled when locked) + ADDED "Thêm/Sửa thông tin nợ" row for non-transfer transactions (mirror AmountCard condition).
- `MobileEditTransactionSheet.tsx`: mockup "Sửa giao dịch": small center amount, Ghi chú field, Ngày value row (native `input type="date"` behind the row), hint `amountHint`; save via the same API calls as `EditTransactionDialog`.
- `MobileDebtInfoSheet.tsx`: ADDED "Thông tin nợ": seg Họ nợ tôi / Tôi nợ họ, Đối tác value row -> partner picker, `BigAmount size="md"` + `Keypad`; save via `updateTransactionDebt` with the same payload rules as `DebtDialog`.
- Delete: confirm action sheet (`deleteTitle`, `deleteSub`) -> `deleteHistoryItem` -> toast -> `router.replace("/history")`.
Modify (wrapper only, DESKTOP IMPACT):
- `frontend/src/app/(dashboard)/history/page.tsx` -> `HistoryDesktopPage` + `ResponsiveSwitch` (keep existing Suspense for `useSearchParams` around desktop tree).
- `frontend/src/app/(dashboard)/history/[id]/page.tsx` -> same pattern.
May extend: `features/history/components/mobile/MobileHistoryRow.tsx` (badges), `utils/mobileHistoryKind.ts`.

## i18n keys used
`t.mobile.history.*`, `t.mobile.tx.*`, `t.mobile.txSheet.*`, existing `t.history.page.tagHelp.*`.

## Acceptance criteria
- Every History parity row at 375px. Edit note/date, edit debt, delete hit same endpoints as desktop. Locked transactions cannot be edited or deleted.
- Desktop `/history` (with query params) and `/history/[id]` pixel-identical.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/history" src/features/history/components/mobile src/features/history/utils/mobileHistoryKind.ts`

## Risks
- Client-side chip filter over paged data may show partial results (auto-load cap mitigates; Q10 backend filter later).
- Date timezone on edit: reuse the exact conversion in `EditTransactionDialog`.
Rollback: revert 2 page files.
