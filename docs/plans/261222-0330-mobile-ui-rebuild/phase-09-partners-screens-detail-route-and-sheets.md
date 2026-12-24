# Phase 09: Partners list, new /partners/[id], partner create/edit sheets

## Overview
- Worker: **omp**. Effort 5h. Depends 07 (history row).
- Partner filter in history API: VERIFIED. `GET /api/transactions?partnerId=` exists (`backend/src/API/Controllers/TransactionsController.cs` `[FromQuery] Guid? partnerId`; frontend `getHistoryByPartner` in `features/history/api/history.ts`). No backend work, no blocker.

## Read first
`frontend/src/app/(dashboard)/partners/page.tsx` (default partner via `getUserPreferences`/`updateDefaultPartner`, localStorage `defaultPartnerId`, dialogs), `features/debt/api/debtPartners.ts`, `hooks/useDebtPartners.ts`, `components/DebtPartnerForm.tsx`, `HybridBalanceInput.tsx` (balance sign rules), `PartnerRepaymentDialog.tsx`, mockup `app.js` `pages.partners`, `pages.person`, `pRow`, `missing-screens.html` "Đối tác mới", "Sửa đối tác". Parity rows "Partners".

## Owned files
Create in `frontend/src/app/(dashboard)/partners/_mobile/`:
- `MobilePartnersScreen.tsx`: header Đối tác + plus "Thêm đối tác"; search (foldText); seg filter Tất cả / Họ nợ tôi / Tôi nợ họ; rows (initial, name, state sub + ADDED "Mặc định", amount green/red, settled no amount) -> `/partners/[id]`; empty, no-match, error + retry.
- `MobilePartnerDetailScreen.tsx`: header = name, back `/partners`, action edit (pencil, `editAria`) -> edit sheet; hero state label + big balance + repay button (`openQuickEntry({ mode: "repay", partnerId, amount: abs(balance) })`, only when balance != 0); ADDED "Đối tác mặc định" switch row; day groups via `MobileHistoryDayGroups` from `getHistoryByPartner` (pageSize 20) + "Xem thêm"; refresh on `subscribeToHistoryRefresh` and partner refresh; not found state.
- `MobilePartnerFormSheet.tsx`: Tên field, seg Họ nợ tôi / Tôi nợ họ, `BigAmount size="md"` (tap shows `Keypad`, physical keys via `usePhysicalKeypad`), hint (`openingHint` on create, `editHint` on edit), edit shows Xóa đối tác danger -> confirm; signed balance = seg sign x amount (same convention as `HybridBalanceInput`: + receivable); create disabled until name filled; uses debt API functions / hook already used by desktop page.
- `useMobilePartnerDetail.ts`: partner (from `useDebtPartners` list, fallback `getDebtPartnerById`), paged partner history, default partner state + toggle (`updateDefaultPartner` + localStorage, mirror desktop).
Create route:
- `frontend/src/app/(dashboard)/partners/[id]/page.tsx`: `ResponsiveSwitch` mobile = `MobilePartnerDetailScreen`, desktop = small client component that `router.replace("/partners")` (DESKTOP IMPACT: new route only; desktop has no detail page).
Modify:
- `frontend/src/app/(dashboard)/partners/page.tsx` -> `PartnersDesktopPage` + `ResponsiveSwitch` (wrapper only).

## i18n keys used
`t.mobile.partners.*`, `t.mobile.partnerSheet.*`, `t.mobile.common.*`.

## Acceptance criteria
- Create with opening balance both signs, edit name and balance, delete, set/unset default, repay from detail all hit the same endpoints as desktop.
- Detail history shows only that partner's transactions.
- `/partners/[id]` at 1280px redirects to `/partners`; `/partners` desktop pixel-identical.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/partners"`

## Risks
Balance edit is a manual correction (no wallet change): hint text states it (mockup). Page catalog count 19 -> 20 (phase-13). Rollback: delete `[id]` route, revert page file.
