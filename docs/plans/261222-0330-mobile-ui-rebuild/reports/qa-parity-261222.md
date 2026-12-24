# QA parity report

Source contract: `docs/plans/261222-0330-mobile-ui-rebuild/phase-00-parity-checklist.md`.
Method: static row-by-row audit against the mobile screen and helper files named in each row. The `Plan` column preserves the original planning status; `QA status` is the code check result.

## Summary

- Rows audited: 106 (plus 3 Not covered items).
- MISSING rows: 2.

### MISSING rows listed explicitly

1. Shell: `Sidebar logo, app name, "Xin chào {name}"` -> `frontend/src/app/(dashboard)/profile/_mobile/MobileAccountGroup.tsx`. Only the display name row exists (`profile.name || profile.username`); the sidebar logo, app name, and `"Xin chào {name}"` greeting copy have no mobile equivalent.
2. History: `Pagination, page size, "showing x of y"` -> `frontend/src/app/(dashboard)/history/_mobile/useMobileHistoryList.ts` and `MobileHistoryScreen.tsx`. `Xem thêm` and the `x / y` caption exist, but page size is fixed at 20 and there is no equivalent of the desktop `PAGE_SIZE_OPTIONS` selector.

ADDED rows from the original plan are preserved in the `Plan` column for user review.

## Shell (`frontend/src/app/(dashboard)/layout.tsx`)

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| Sidebar nav: dashboard, wallets, partners | F | Bottom nav slots 1, 2, 4 | mockup | OK | `frontend/src/app/(dashboard)/_mobile/MobileBottomNav.tsx` |
| Sidebar nav: quick-deduct | F | Raised centre button, opens B2 sheet | mockup | OK | `frontend/src/app/(dashboard)/_mobile/MobileBottomNav.tsx`, `frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntrySheet.tsx` |
| Sidebar nav: history, transfer, help, profile | F | "Thêm" sheet rows | mockup | OK | `frontend/src/app/(dashboard)/_mobile/MobileMoreSheet.tsx` |
| Sidebar logo, app name, "Xin chào {name}" | D | Settings screen, top account group (display name row) | ADDED | MISSING | `frontend/src/app/(dashboard)/profile/_mobile/MobileAccountGroup.tsx` (display name row only; no logo, app name, or greeting copy) |
| Sign out | F | Settings, last row "Đăng xuất" | mockup | OK | `frontend/src/app/(dashboard)/profile/_mobile/MobileSettingsScreen.tsx` |
| Sidebar collapse button | F | none | n/a | OK | `frontend/src/app/(dashboard)/layout.tsx` (desktop only) |
| PrivacyQuickToggle (press and hold to show while hidden) | F | Header eye: tap toggles hide (mockup); press and hold while hidden = temporary show | mockup + ADDED | OK | `frontend/src/app/(dashboard)/_mobile/MobileTopBar.tsx` |
| Toaster (sonner) | D | Same Toaster, kept | mockup (toast) | OK | `frontend/src/app/(dashboard)/layout.tsx` |
| 60 s profile check, sign-out on failure | F | Unchanged layout logic | n/a | OK | `frontend/src/app/(dashboard)/layout.tsx` |

## Home `/dashboard` (= `/wallets/dashboard`)

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| PageHeader title | D | Header title "Tổng quan" | mockup | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeScreen.tsx` |
| PageHeader description | D | none (all page descriptions) | Q2 | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeScreen.tsx` (Q2 decision) |
| SummaryCards netWorth | D | Hero big number | mockup | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeHero.tsx` |
| SummaryCards receivable, payable | D | Hero split | mockup | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeHero.tsx` |
| SummaryCards totalCash | D | Hero third line "Tiền trong ví" under split | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeHero.tsx` |
| StatsCards total wallets (parent, child counts) | D | Group "Số liệu" row: wallets count, sub "x ví cha, y ví con" | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeStats.tsx` |
| StatsCards partners count, receivable/payable counts | D | Group "Số liệu" row: partners count, sub counts | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeStats.tsx` |
| DailyLimitCard spent / limit bar | D | Limit group with bar | mockup | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileDailyLimitGroup.tsx` |
| DailyLimitCard remaining or over amount | D | Small line under bar | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileDailyLimitGroup.tsx` |
| DailyLimitCard off state "turn on in settings" | D/F | Group row linking to Settings | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileDailyLimitGroup.tsx` |
| SpendingChart bars | D | Week chart (7 bars, day period) | mockup | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileSpendingChart.tsx` |
| SpendingChart period day/month/quarter | F | Chips above chart | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileSpendingChart.tsx` |
| SpendingChart "last N" selector | F | Fixed N per period (day 7, month 6, quarter 4) | Q3 | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileSpendingChart.tsx` (`BAR_COUNT`) |
| SpendingChart limit line, days over limit, trend | D | Dashed limit line on bars + caption "x ngày vượt giới hạn", trend caption | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileSpendingChart.tsx` |
| SpendingChart loading, error retry, no data | D/F | Same states in chart group | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileSpendingChart.tsx` |
| WalletsPanel (parents, children balances, default) | D | Sec "Ví" with parent rows + "Xem tất cả" to Wallets tab | ADDED | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeWallets.tsx` |
| RecentHistoryPanel (5 rows, payer mode, transfer, partner, unchanged wallet) | D/F | Sec "Gần đây" + "Xem tất cả", 5 rows | mockup | OK | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeScreen.tsx`, `useMobileHomeData.ts`, `frontend/src/features/history/components/mobile/MobileHistoryRow.tsx` |

## Quick entry `/quick-deduct`, transfer `/transfer`, repay dialog

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| Tabs quick debt / adjustment | F | B2 cells Chi/Thu and Có nợ | mockup | OK | `frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntryModeCells.tsx` |
| Adjustment direction add/subtract | F | Tap Chi cell flips Chi/Thu | mockup | OK | `QuickEntryModeCells.tsx`, `frontend/src/features/transaction/model/quickEntry.ts` |
| Total, debt amount, who paid | F | Big amount, split row + "Chia thế nào?", Tôi trả/Họ trả flip | mockup | OK | `QuickEntryForm.tsx`, `QuickEntryRows.tsx`, `QuickEntrySplitPanel.tsx`, `QuickEntryModeCells.tsx` |
| Partner select (+ clear) | F | Đối tác row + picker (clear n/a: Chi/Thu has no partner) | mockup | OK | `QuickEntryRows.tsx`, `QuickEntryPicker.tsx` (clear n/a per contract) |
| Wallet select (child wallets) | F | Ví row + picker grouped by parent | mockup | OK | `QuickEntryRows.tsx`, `QuickEntryPicker.tsx` |
| Note | F | Memo input | mockup | OK | `QuickEntryForm.tsx` |
| Validation messages | D | Hint line + disabled Lưu | mockup | OK | `QuickEntrySheet.tsx`, `quickEntryHint.ts`, `quickEntry.ts` |
| Debt notification message after save | D | Toast description after save | ADDED | OK | `useQuickEntrySave.ts`, `QuickEntrySheet.tsx` (`toast.message`) |
| Default partner/wallet from localStorage | F | Initial selection | mockup | OK | `quickEntryDefaults.ts` |
| Transfer from/to, amount, note | F | B2 move mode | mockup | OK | `QuickEntryRows.tsx`, `QuickEntryForm.tsx`, `quickEntry.ts` |
| Transfer swap wallets button | F | Swap icon button between Từ ví and Đến ví rows | ADDED | OK | `QuickEntryRows.tsx`, `QuickEntrySheet.tsx` |
| Transfer available balance | D | Right value on wallet rows | mockup | OK | `QuickEntryRows.tsx`, `QuickEntryPicker.tsx` |
| WalletBalancePanel (all balances, total) | D | Picker shows balances; total on Wallets hero | ADDED | OK | `QuickEntryPicker.tsx`, `frontend/src/app/(dashboard)/wallets/_mobile/MobileWalletsScreen.tsx` |
| Repay dialog: wallet, amount, note, outstanding check | F | B2 repay mode from partner detail | mockup | OK | `frontend/src/app/(dashboard)/partners/_mobile/MobilePartnerDetailScreen.tsx`, `QuickEntrySheet.tsx`, `QuickEntryRows.tsx`, `QuickEntryForm.tsx` |
| Repay payer mode toggle | F | Auto by balance sign (only mode that reduces debt; desktop rejects the other) | mockup | OK | `frontend/src/features/transaction/model/quickEntry.ts` (`buildQuickEntryRequest` repay) |

## Wallets `/wallets`, `/wallets/[id]`

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| Parent list with balance, sub count | D | Parent rows | mockup | OK | `frontend/src/app/(dashboard)/wallets/_mobile/MobileWalletsScreen.tsx` |
| Parent description, "has default" badge | D | Row sub line: "N ví con, có ví mặc định"; description in parent hero | ADDED | OK | `MobileWalletsScreen.tsx`, `MobileWalletDetailScreen.tsx` |
| WalletsStats total balance, counts, aggregated | D | Hero on Wallets list | ADDED | OK | `MobileWalletsScreen.tsx`, `useMobileWalletsData.ts` (`aggregateBalance`) |
| Search | F | Search field (flat results) | mockup | OK | `MobileWalletsScreen.tsx`, `frontend/src/lib/utils/foldText.ts` |
| Sort (name asc/desc, balance high/low) | F | Chips row under search | ADDED | OK | `MobileWalletsScreen.tsx` |
| Create parent | F | Header plus, "Ví mới" sheet, group "Không thuộc nhóm" | mockup + ADDED option | OK | `MobileWalletsScreen.tsx`, `MobileWalletFormSheet.tsx`, `MobileWalletGroupPicker.tsx` |
| Edit / delete parent (with children warning, cannot delete) | F/D | Parent hero "Sửa" button, "Sửa ví" sheet, Xóa ví + confirm sheet with warning | mockup sheet + ADDED button | OK | `MobileWalletDetailScreen.tsx`, `MobileWalletFormSheet.tsx`, `MobileWalletDeleteConfirm.tsx` |
| Empty states | D | Empty text + create button | mockup | OK | `MobileWalletsScreen.tsx` |
| Error + retry | D/F | Error group + retry | ADDED | OK | `MobileWalletsScreen.tsx` |
| WalletHeader parent/sub badge, description | D | Hero label and description | ADDED | OK | `MobileWalletDetailScreen.tsx` |
| Overview current balance, own balance, sub count | D | Hero big + split (own balance, sub count) | mockup + ADDED | OK | `MobileWalletDetailScreen.tsx`, `useMobileWalletsData.ts` |
| Child list rows, default marker | D | Rows "Mặc định" | mockup | OK | `MobileWalletDetailScreen.tsx` |
| Set default / unset default | F | Action sheet "Đặt làm mặc định" / "Bỏ mặc định" | mockup + ADDED | OK | `MobileWalletActionSheet.tsx`, `MobileWalletDetailScreen.tsx` |
| Edit child, detach (DetachWalletModal), attach | F | "Sửa ví" sheet, "Thuộc nhóm" picker incl. "Không thuộc nhóm" | mockup | OK | `MobileWalletFormSheet.tsx`, `MobileWalletGroupPicker.tsx` |
| Delete child | F | Action sheet / edit sheet Xóa ví | mockup | OK | `MobileWalletActionSheet.tsx`, `MobileWalletDeleteConfirm.tsx`, `MobileWalletFormSheet.tsx` |
| Create child | F | Header plus "Tạo ví con" | mockup | OK | `MobileWalletDetailScreen.tsx`, `MobileWalletFormSheet.tsx` |
| Wallet not found | D | Empty text + back | ADDED | OK | `MobileWalletDetailScreen.tsx` |

## Partners `/partners`, `/partners/[id]` (new)

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| List name, balance, they owe / I owe / no debt | D | Partner rows | mockup | OK | `frontend/src/app/(dashboard)/partners/_mobile/MobilePartnersScreen.tsx` |
| Search | F | Search field | mockup | OK | `MobilePartnersScreen.tsx`, `frontend/src/lib/utils/foldText.ts` |
| Add partner (name, opening balance) | F | Header plus, "Đối tác mới" sheet | mockup | OK | `MobilePartnersScreen.tsx`, `MobilePartnerFormSheet.tsx`, `usePartnerFormState.ts` |
| Edit name, edit balance | F | Detail header edit, "Sửa đối tác" sheet | mockup | OK | `MobilePartnerDetailScreen.tsx`, `MobilePartnerFormSheet.tsx` |
| Delete partner | F | Edit sheet Xóa đối tác + confirm | mockup | OK | `MobilePartnerFormSheet.tsx`, `MobilePartnerDeleteConfirm.tsx` |
| Set / unset default partner | F | Detail hero secondary row "Đối tác mặc định" switch; "Mặc định" on list sub | ADDED | OK | `MobilePartnerDetailScreen.tsx`, `MobilePartnersScreen.tsx`, `useMobilePartnerDetail.ts` |
| Repay | F | Detail hero button, B2 repay | mockup | OK | `MobilePartnerDetailScreen.tsx`, `frontend/src/app/(dashboard)/_mobile/quick-entry/QuickEntrySheet.tsx` |
| Empty / search empty / load error | D | Empty text, error + retry | mockup + ADDED | OK | `MobilePartnersScreen.tsx` |
| Partner transaction history (new) | D | Detail day groups | mockup | OK | `MobilePartnerDetailScreen.tsx`, `useMobilePartnerDetail.ts`, `frontend/src/features/history/components/mobile/MobileHistoryDayGroups.tsx` |

## History `/history`, `/history/[id]`

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| Search | F | Search field | mockup | OK | `frontend/src/app/(dashboard)/history/_mobile/MobileHistoryScreen.tsx` |
| Kind chips (Chi, Nhận, Có nợ, Trả nợ, Chuyển tiền) | F | Chips | mockup (new filter) | OK | `MobileHistoryFilters.tsx` |
| Desktop tags bill / consume / salary / repay filter | F | Extra chips after mockup chips | ADDED | OK | `MobileHistoryFilters.tsx` |
| Tag help dialog | D | "?" chip opens action sheet with tag help | ADDED | OK | `MobileHistoryFilters.tsx` |
| Wallet filter | F | "Ví" chip opens wallet picker; chip shows wallet name | ADDED | OK | `MobileHistoryFilters.tsx` |
| Sort newest / oldest | F | Sort chip toggle | ADDED | OK | `MobileHistoryFilters.tsx`, `useMobileHistoryList.ts` |
| Pagination, page size, "showing x of y" | F/D | "Xem thêm" button + caption "x / y giao dịch" | ADDED | MISSING | `useMobileHistoryList.ts` (`PAGE_SIZE = 20` fixed), `MobileHistoryScreen.tsx` (no page size selector like desktop `PAGE_SIZE_OPTIONS`) |
| Row: amount sign, wallet + parent, partner, payer mode, transfer in/out, wallet unchanged | D | Row title/sub/right | mockup | OK | `frontend/src/features/history/components/mobile/MobileHistoryRow.tsx`, `frontend/src/features/history/utils/mobileHistoryKind.ts` |
| Row: kind tag, locked badge, missing debt amount warning | D | Small badges in row sub | ADDED | OK | `frontend/src/features/history/components/mobile/MobileHistoryRow.tsx` |
| Detail header, locked badge | D | Header "Giao dịch" + lock line | mockup + ADDED | OK | `MobileTransactionDetailScreen.tsx` |
| AmountCard amount, transfer in/out, wallet unchanged | D | Center big amount | mockup | OK | `MobileTransactionDetailScreen.tsx`, `mobileHistoryKind.ts` |
| WalletInfoCard wallet, parent, date, created | D | Info rows (Tạo lúc added) | mockup + ADDED | OK | `MobileTransactionDetailScreen.tsx` |
| TransferDetailsCard from/to | D | Info rows | mockup | OK | `MobileTransactionDetailScreen.tsx` |
| DebtInfoCard total, debt, who paid | D | Info rows (Tổng added) | mockup + ADDED | OK | `MobileTransactionDetailScreen.tsx` |
| NoteCard | D | Title + "Ghi chú" row when note exists | ADDED | OK | `MobileTransactionDetailScreen.tsx` |
| Edit note + date | F | "Sửa giao dịch" sheet | mockup | OK | `MobileEditTransactionSheet.tsx`, `useMobileTransaction.ts` |
| Add / edit debt info (DebtDialog: partner, direction, amount) | F | "Thông tin nợ" sheet (seg + partner li row + big amount keypad) | ADDED | OK | `MobileDebtInfoSheet.tsx`, `useMobileTransaction.ts` |
| Delete | F | Xóa + confirm action sheet | mockup | OK | `MobileTransactionDetailScreen.tsx`, `useMobileTransaction.ts` |

## Settings `/profile`

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| Username, email | D | Rows | mockup | OK | `frontend/src/app/(dashboard)/profile/_mobile/MobileAccountGroup.tsx` |
| Edit username / email + save | F | Row tap opens field sheet | ADDED | OK | `MobileAccountGroup.tsx`, `MobileFieldSheet.tsx` |
| Member since | D | Row | ADDED | OK | `MobileAccountGroup.tsx` |
| Change password dialog | F | "Mật khẩu: Đổi" row opens password sheet (auth field blocks) | mockup row + ADDED sheet | OK | `MobileAccountGroup.tsx`, `MobilePasswordSheet.tsx` |
| Language | F | Row opens action sheet Tiếng Việt / English | mockup row + ADDED sheet | OK | `MobilePrivacyGroup.tsx` |
| Hide money | F | Switch | mockup | OK | `MobilePrivacyGroup.tsx` |
| Daily limit toggle | F | Switch | mockup | OK | `MobilePrivacyGroup.tsx` |
| Daily limit amount + save | F | Row opens keypad sheet | ADDED | OK | `MobilePrivacyGroup.tsx`, `MobileLimitSheet.tsx` |
| Push enable/disable | F | Switch | mockup | OK | `MobileNotificationsGroup.tsx` |
| Push unsupported / permission blocked | D | Switch sub text, switch disabled | ADDED | OK | `MobileNotificationsGroup.tsx` |
| Push send test | F | Row "Gửi thử" | ADDED | OK | `MobileNotificationsGroup.tsx` |
| Log reminder toggle + time | F | Switch (mockup) + time row (native time input) | mockup + ADDED | OK | `MobileNotificationsGroup.tsx`, `MobileTimeRow.tsx` |
| Debt reminder toggle + weekday + time | F | Switch + weekday row (action sheet) + time row | mockup + ADDED | OK | `MobileNotificationsGroup.tsx`, `MobileTimeRow.tsx` |
| Reminder time note, device hint, load error retry | D | Group footer text, retry row | ADDED | OK | `MobileNotificationsGroup.tsx` |

## Help `/help`

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| 3 quick Q/A | D | details rows | mockup | OK | `frontend/src/app/(dashboard)/help/_mobile/MobileHelpScreen.tsx`, `MobileHelpDetails.tsx` |
| 5 guide sections (wallets, partners, quick deduct, transfer, scenarios) + intro | D | Sec headers + details rows using existing `t.help` content | ADDED | OK | `MobileHelpGuide.tsx`, `MobileHelpScenarios.tsx` |

## Auth `(auth)`

| Desktop/old element | T | Mobile location | Plan | QA status | File / evidence |
|---|---|---|---|---|---|
| Login: username, password show/hide, forgot link, register link | F | Login screen | mockup | OK | `frontend/src/app/(auth)/login/_mobile/MobileLoginScreen.tsx` |
| Auth layout tagline, logo | D | Brand block | mockup | OK | `MobileLoginScreen.tsx` (brand block with M logo glyph, greeting, loginLead per approved mockup) |
| Register: name, username, email, password, live rules | F/D | Register screen, rule chips | mockup | OK | `frontend/src/app/(auth)/register/_mobile/MobileRegisterScreen.tsx` |
| Forgot: input (username or email), spam warning, submitted notice, back to login | F/D | Forgot screen, inline notice; back = header back | mockup | OK | `frontend/src/app/(auth)/forgot-password/_mobile/MobileForgotScreen.tsx`, `frontend/src/app/(auth)/_mobile/MobileAuthFrame.tsx` |
| Reset: new + confirm, mismatch, invalid token, success + redirect, login now | F/D | Reset screen; invalid token and success states | mockup + ADDED | OK | `frontend/src/app/(auth)/reset-password/_mobile/MobileResetScreen.tsx` |

## Not covered (questions)

| Item | Note | QA status | File / evidence |
|---|---|---|---|
| Landing `/` | Public marketing page, not in mockup. Q4 | OK (Q4 decision: untouched) | `frontend/src/app/page.tsx` |
| Legacy `/wallet`, `/workspace` | Not linked anywhere. Q5 | OK (Q5 decision: untouched) | `frontend/src/app/(dashboard)/wallet/page.tsx`, `frontend/src/app/(dashboard)/workspace/page.tsx` |
| Page descriptions (PageHeader description) on every page | Q2 | OK (Q2 decision: dropped on mobile) | `frontend/src/app/(dashboard)/wallets/dashboard/_mobile/MobileHomeScreen.tsx` |
