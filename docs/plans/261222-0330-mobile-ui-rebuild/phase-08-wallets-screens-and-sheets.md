# Phase 08: Wallets list, parent detail, wallet actions, wallet create/edit sheets

## Overview
- Worker: **omp**. Effort 5h. Depends 07.

## Read first
`frontend/src/app/(dashboard)/wallets/page.tsx`, `wallets/[id]/page.tsx`, `features/wallet/components/WalletsPage/*`, `WalletDetail/*`, `DetachWalletModal.tsx`, `features/wallet/hooks/useWallets.ts` (`useCreateWallet`, `useUpdateWallet`, `useDeleteWallet`), `features/wallet/types/wallet.ts`, `features/user/api/userApi.ts` (`getUserPreferences`, `updateDefaultWallet`; desktop also writes localStorage `defaultWalletId`), mockup `app.js` `pages.wallet`, `pages.parent`, `list()`, `A.wallet`, `missing-screens.html` frames "Tạo ví", "Sửa ví". Parity rows "Wallets".

## Owned files
Create in `frontend/src/app/(dashboard)/wallets/_mobile/`:
- `MobileWalletsScreen.tsx`: header title Ví, plus action "Tạo ví"; ADDED hero total balance + "x ví cha, y ví con"; search (flat matches "N ví" + child rows with parent sub, accent-insensitive); ADDED sort chips (name asc/desc, balance high/low, same comparators as `WalletSearchSort`); parent rows (child count, ADDED "có ví mặc định", balance) -> `/wallets/[id]`; empty + create; error + retry.
- `MobileWalletDetailScreen.tsx`: header title = parent name, back `/wallets`, plus "Tạo ví con"; hero: label "Tổng {n} ví con" (mockup) + ADDED badge/description + split own balance / sub count + ADDED "Sửa" button (opens edit sheet for the parent); sec "Ví con" rows (Mặc định sub, balance) -> action sheet; not found state. If the wallet is a child (no children, has parent), show its own hero and the same actions.
- `MobileWalletActionSheet.tsx`: title wallet name, sub "parent, balance"; items Ghi giao dịch (`openQuickEntry({ mode: "out", walletId })`), Chuyển tiền từ ví này (`move`), Đặt làm mặc định or ADDED Bỏ mặc định (`updateDefaultWallet` + localStorage, toast), Sửa ví (sheet), Xóa ví (danger -> confirm action sheet).
- `MobileWalletFormSheet.tsx`: mockup "Ví mới"/"Sửa ví": Tên ví field, "Thuộc nhóm" value row -> group picker, Mô tả field; edit shows Xóa ví danger button; save via `useCreateWallet` / `useUpdateWallet`. Default group = group being viewed (root = "Không thuộc nhóm").
- `MobileWalletGroupPicker.tsx`: list of parent wallets + ADDED "Không thuộc nhóm"; covers detach/attach parity. A wallet that has children cannot be moved under a parent (mirror desktop validation; read `DetachWalletModal`/`WalletDialogs` for rules).
- `MobileWalletDeleteConfirm.tsx`: confirm action sheet; when wallet has children show `deleteChildrenWarning` and disable Xóa (mirror desktop `cannotDelete`).
- `useMobileWalletsData.ts`: wallets + default wallet id (preferences then localStorage, like desktop pages).
Modify (DESKTOP IMPACT: wrapper only):
- `frontend/src/app/(dashboard)/wallets/page.tsx` -> `WalletsDesktopPage` + `ResponsiveSwitch`.
- `frontend/src/app/(dashboard)/wallets/[id]/page.tsx` -> `WalletDetailDesktopPage` + `ResponsiveSwitch`.

## i18n keys used
`t.mobile.wallets.*`, `t.mobile.walletSheet.*`, `t.mobile.common.*`.

## Acceptance criteria
- All Wallets parity rows reachable at 375px; create, edit, move group, set/unset default, delete work against API (Network shows same endpoints as desktop).
- Search "dien" finds "Điện nước".
- Desktop `/wallets`, `/wallets/[id]` pixel-identical. Files < 200 lines.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/wallets/_mobile" "src/app/(dashboard)/wallets/page.tsx" "src/app/(dashboard)/wallets/[id]/page.tsx"`

## Risks
Parent balance semantics (aggregated vs own): reuse desktop `WalletsStats`/`WalletOverviewCard` formulas verbatim. Rollback: revert 2 page files.
