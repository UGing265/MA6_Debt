# Phase 00: Functional and display parity checklist

Rule from user: every feature AND every piece of displayed info on any current page (desktop or old mobile) must have a place in the new mobile UI. This table is the contract; phase-13 QA ticks every row.
Status legend: `mockup` = in approved mockup (`index.html`/`app.js` or `missing-screens.html`); `ADDED` = added, not in mockup, built from mockup blocks (hero, group rows, sec header, chips, seg, week chart, sheet, field, li row, keypad), user should review; `Q` = no place yet, see plan.md questions; `n/a` = desktop-only by nature.
Type: F = function, D = displayed info.

## Shell (`app/(dashboard)/layout.tsx`)
| Desktop/old element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| Sidebar nav: dashboard, wallets, partners | F | Bottom nav slots 1, 2, 4 | mockup | 03 |
| Sidebar nav: quick-deduct | F | Raised centre button, opens B2 sheet | mockup | 03/05 |
| Sidebar nav: history, transfer, help, profile | F | "Thêm" sheet rows | mockup | 03 |
| Sidebar logo, app name, "Xin chào {name}" | D | Settings screen, top account group (display name row) | ADDED | 11 |
| Sign out | F | Settings, last row "Đăng xuất" | mockup | 11 |
| Sidebar collapse button | F | none | n/a | |
| PrivacyQuickToggle (press and hold to show while hidden) | F | Header eye: tap toggles hide (mockup); press and hold while hidden = temporary show | mockup + ADDED | 03 |
| Toaster (sonner) | D | Same Toaster, kept | mockup (toast) | 03 |
| 60 s profile check, sign-out on failure | F | Unchanged layout logic | n/a | |

## Home `/dashboard` (= `/wallets/dashboard`)
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| PageHeader title | D | Header title "Tổng quan" | mockup | 07 |
| PageHeader description | D | none (all page descriptions) | Q2 | |
| SummaryCards netWorth | D | Hero big number | mockup | 07 |
| SummaryCards receivable, payable | D | Hero split | mockup | 07 |
| SummaryCards totalCash | D | Hero third line "Tiền trong ví" under split | ADDED | 07 |
| StatsCards total wallets (parent, child counts) | D | Group "Số liệu" row: wallets count, sub "x ví cha, y ví con" | ADDED | 07 |
| StatsCards partners count, receivable/payable counts | D | Group "Số liệu" row: partners count, sub counts | ADDED | 07 |
| DailyLimitCard spent / limit bar | D | Limit group with bar | mockup | 07 |
| DailyLimitCard remaining or over amount | D | Small line under bar | ADDED | 07 |
| DailyLimitCard off state "turn on in settings" | D/F | Group row linking to Settings | ADDED | 07 |
| SpendingChart bars | D | Week chart (7 bars, day period) | mockup | 07 |
| SpendingChart period day/month/quarter | F | Chips above chart | ADDED | 07 |
| SpendingChart "last N" selector | F | Fixed N per period (day 7, month 6, quarter 4) | Q3 | 07 |
| SpendingChart limit line, days over limit, trend | D | Dashed limit line on bars + caption "x ngày vượt giới hạn", trend caption | ADDED | 07 |
| SpendingChart loading, error retry, no data | D/F | Same states in chart group | ADDED | 07 |
| WalletsPanel (parents, children balances, default) | D | Sec "Ví" with parent rows + "Xem tất cả" to Wallets tab | ADDED | 07 |
| RecentHistoryPanel (5 rows, payer mode, transfer, partner, unchanged wallet) | D/F | Sec "Gần đây" + "Xem tất cả", 5 rows | mockup | 07 |

## Quick entry `/quick-deduct`, transfer `/transfer`, repay dialog
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| Tabs quick debt / adjustment | F | B2 cells Chi/Thu and Có nợ | mockup | 05 |
| Adjustment direction add/subtract | F | Tap Chi cell flips Chi/Thu | mockup | 05 |
| Total, debt amount, who paid | F | Big amount, split row + "Chia thế nào?", Tôi trả/Họ trả flip | mockup | 05 |
| Partner select (+ clear) | F | Đối tác row + picker (clear n/a: Chi/Thu has no partner) | mockup | 05 |
| Wallet select (child wallets) | F | Ví row + picker grouped by parent | mockup | 05 |
| Note | F | Memo input | mockup | 05 |
| Validation messages | D | Hint line + disabled Lưu | mockup | 05 |
| Debt notification message after save | D | Toast description after save | ADDED | 05 |
| Default partner/wallet from localStorage | F | Initial selection | mockup | 04 |
| Transfer from/to, amount, note | F | B2 move mode | mockup | 05 |
| Transfer swap wallets button | F | Swap icon button between Từ ví and Đến ví rows | ADDED | 05 |
| Transfer available balance | D | Right value on wallet rows | mockup | 05 |
| WalletBalancePanel (all balances, total) | D | Picker shows balances; total on Wallets hero | ADDED | 05/08 |
| Repay dialog: wallet, amount, note, outstanding check | F | B2 repay mode from partner detail | mockup | 05/09 |
| Repay payer mode toggle | F | Auto by balance sign (only mode that reduces debt; desktop rejects the other) | mockup | 04 |

## Wallets `/wallets`, `/wallets/[id]`
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| Parent list with balance, sub count | D | Parent rows | mockup | 08 |
| Parent description, "has default" badge | D | Row sub line: "N ví con, có ví mặc định"; description in parent hero | ADDED | 08 |
| WalletsStats total balance, counts, aggregated | D | Hero on Wallets list | ADDED | 08 |
| Search | F | Search field (flat results) | mockup | 08 |
| Sort (name asc/desc, balance high/low) | F | Chips row under search | ADDED | 08 |
| Create parent | F | Header plus, "Ví mới" sheet, group "Không thuộc nhóm" | mockup + ADDED option | 08 |
| Edit / delete parent (with children warning, cannot delete) | F/D | Parent hero "Sửa" button, "Sửa ví" sheet, Xóa ví + confirm sheet with warning | mockup sheet + ADDED button | 08 |
| Empty states | D | Empty text + create button | mockup | 08 |
| Error + retry | D/F | Error group + retry | ADDED | 08 |
| WalletHeader parent/sub badge, description | D | Hero label and description | ADDED | 08 |
| Overview current balance, own balance, sub count | D | Hero big + split (own balance, sub count) | mockup + ADDED | 08 |
| Child list rows, default marker | D | Rows "Mặc định" | mockup | 08 |
| Set default / unset default | F | Action sheet "Đặt làm mặc định" / "Bỏ mặc định" | mockup + ADDED | 08 |
| Edit child, detach (DetachWalletModal), attach | F | "Sửa ví" sheet, "Thuộc nhóm" picker incl. "Không thuộc nhóm" | mockup | 08 |
| Delete child | F | Action sheet / edit sheet Xóa ví | mockup | 08 |
| Create child | F | Header plus "Tạo ví con" | mockup | 08 |
| Wallet not found | D | Empty text + back | ADDED | 08 |

## Partners `/partners`, `/partners/[id]` (new)
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| List name, balance, they owe / I owe / no debt | D | Partner rows | mockup | 09 |
| Search | F | Search field | mockup | 09 |
| Add partner (name, opening balance) | F | Header plus, "Đối tác mới" sheet | mockup | 09 |
| Edit name, edit balance | F | Detail header edit, "Sửa đối tác" sheet | mockup | 09 |
| Delete partner | F | Edit sheet Xóa đối tác + confirm | mockup | 09 |
| Set / unset default partner | F | Detail hero secondary row "Đối tác mặc định" switch; "Mặc định" on list sub | ADDED | 09 |
| Repay | F | Detail hero button, B2 repay | mockup | 09 |
| Empty / search empty / load error | D | Empty text, error + retry | mockup + ADDED | 09 |
| Partner transaction history (new) | D | Detail day groups | mockup | 09 |

## History `/history`, `/history/[id]`
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| Search | F | Search field | mockup | 10 |
| Kind chips (Chi, Nhận, Có nợ, Trả nợ, Chuyển tiền) | F | Chips | mockup (new filter) | 10 |
| Desktop tags bill / consume / salary / repay filter | F | Extra chips after mockup chips | ADDED | 10 |
| Tag help dialog | D | "?" chip opens action sheet with tag help | ADDED | 10 |
| Wallet filter | F | "Ví" chip opens wallet picker; chip shows wallet name | ADDED | 10 |
| Sort newest / oldest | F | Sort chip toggle | ADDED | 10 |
| Pagination, page size, "showing x of y" | F/D | "Xem thêm" button + caption "x / y giao dịch" | ADDED | 10 |
| Row: amount sign, wallet + parent, partner, payer mode, transfer in/out, wallet unchanged | D | Row title/sub/right | mockup | 10 |
| Row: kind tag, locked badge, missing debt amount warning | D | Small badges in row sub | ADDED | 10 |
| Detail header, locked badge | D | Header "Giao dịch" + lock line | mockup + ADDED | 10 |
| AmountCard amount, transfer in/out, wallet unchanged | D | Center big amount | mockup | 10 |
| WalletInfoCard wallet, parent, date, created | D | Info rows (Tạo lúc added) | mockup + ADDED | 10 |
| TransferDetailsCard from/to | D | Info rows | mockup | 10 |
| DebtInfoCard total, debt, who paid | D | Info rows (Tổng added) | mockup + ADDED | 10 |
| NoteCard | D | Title + "Ghi chú" row when note exists | ADDED | 10 |
| Edit note + date | F | "Sửa giao dịch" sheet | mockup | 10 |
| Add / edit debt info (DebtDialog: partner, direction, amount) | F | "Thông tin nợ" sheet (seg + partner li row + big amount keypad) | ADDED | 10 |
| Delete | F | Xóa + confirm action sheet | mockup | 10 |

## Settings `/profile`
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| Username, email | D | Rows | mockup | 11 |
| Edit username / email + save | F | Row tap opens field sheet | ADDED | 11 |
| Member since | D | Row | ADDED | 11 |
| Change password dialog | F | "Mật khẩu: Đổi" row opens password sheet (auth field blocks) | mockup row + ADDED sheet | 11 |
| Language | F | Row opens action sheet Tiếng Việt / English | mockup row + ADDED sheet | 11 |
| Hide money | F | Switch | mockup | 11 |
| Daily limit toggle | F | Switch | mockup | 11 |
| Daily limit amount + save | F | Row opens keypad sheet | ADDED | 11 |
| Push enable/disable | F | Switch | mockup | 11 |
| Push unsupported / permission blocked | D | Switch sub text, switch disabled | ADDED | 11 |
| Push send test | F | Row "Gửi thử" | ADDED | 11 |
| Log reminder toggle + time | F | Switch (mockup) + time row (native time input) | mockup + ADDED | 11 |
| Debt reminder toggle + weekday + time | F | Switch + weekday row (action sheet) + time row | mockup + ADDED | 11 |
| Reminder time note, device hint, load error retry | D | Group footer text, retry row | ADDED | 11 |

## Help `/help`
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| 3 quick Q/A | D | details rows | mockup | 06 |
| 5 guide sections (wallets, partners, quick deduct, transfer, scenarios) + intro | D | Sec headers + details rows using existing `t.help` content | ADDED | 06 |

## Auth `(auth)`
| Desktop element | T | Mobile location | Status | Phase |
|---|---|---|---|---|
| Login: username, password show/hide, forgot link, register link | F | Login screen | mockup | 12 |
| Auth layout tagline, logo | D | Brand block | mockup | 12 |
| Register: name, username, email, password, live rules | F/D | Register screen, rule chips | mockup | 12 |
| Forgot: input (username or email), spam warning, submitted notice, back to login | F/D | Forgot screen, inline notice; back = header back | mockup | 12 |
| Reset: new + confirm, mismatch, invalid token, success + redirect, login now | F/D | Reset screen; invalid token and success states | mockup + ADDED | 12 |

## Not covered (questions)
| Item | Note |
|---|---|
| Landing `/` | Public marketing page, not in mockup. Q4 |
| Legacy `/wallet`, `/workspace` | Not linked anywhere. Q5 |
| Page descriptions (PageHeader description) on every page | Q2 |
