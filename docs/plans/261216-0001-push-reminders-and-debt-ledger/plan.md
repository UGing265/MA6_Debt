---
title: Push reminders and debt ledger
status: in-review
created: 2026-12-16
branch: feat/push-notification-iphone
---

# Push nhắc việc và sửa sổ nợ

Nối tiếp `.omo/plans/pwa-push-test/plan.md`. Làm trên branch hiện tại, không tạo worktree.

## Nghiệp vụ

1. Tiền rời túi mình là chi. Người khác trả nợ chỉ giảm nợ, không giảm chi, không tính thu nhập.
2. Nhắc ghi sổ: mỗi tối, nếu hôm nay chưa tạo giao dịch nào. Mặc định 21h.
3. Nhắc nợ: mỗi tuần một lần, nếu còn người có số dư khác 0. Mặc định 9h Chủ nhật.
4. Thông báo không ghi tên người và số tiền. Giờ tính theo UTC+7.
5. Ví âm: không chặn, không báo.

| Nút | Ví | Nợ (dương = họ nợ mình) | Chi | Thu nhập |
|---|---|---|---|---|
| Tôi trả (0) | -Total | +DebtAmount | +Total | 0 |
| Họ trả (1) | **0** | -DebtAmount | 0 | 0 |

**User chốt 2026-12-16: chỉ 2 nút.** Họ trả hộ mình hay đưa tiền trả mình là cùng một khái niệm "Họ trả". Ví chỉ cần gần đúng, nên không cộng tiền. Bỏ mode 2 (`PartnerDuaTien`) và bỏ Migration 2. Các mục T3, T4, T5 bên dưới còn nhắc mode 2 là bản cũ, T5b thay thế.

Lỗi hiện có: `QuickDeduct` cộng Total vào ví ở nút 1, nhưng `UpdateTransaction` lại đặt về 0. Tạo rồi sửa cùng một giao dịch ra hai số dư ví khác nhau.

## Task

### T1. PWA và service worker - command-code flash
- Files: `frontend/src/app/manifest.ts` (mới), `frontend/src/app/layout.tsx`, `frontend/public/sw.js`, icon trong `frontend/public/`, `frontend/Dockerfile`
- Manifest `display: standalone`, có icon 192 và 512 đúng kích thước thật.
- `sw.js`: notification thiếu `tag` phải dùng `group-type`, không dùng chung `ma6-debt`.
- Dockerfile copy thêm `pnpm-workspace.yaml` trước khi install.
- Đạt khi: `/manifest.webmanifest` trả 200, `pnpm exec tsc --noEmit` và `pnpm build` exit 0.

### T2. Gửi push chắc chắn - omp sonnet
- Files: `backend/src/Application/Common/Push/`, `IPushNotificationService.cs`, `backend/tests/` (mới), `MA6_Debt.sln`
- Tách hàm gửi chung; `SendTest` dùng lại hàm đó.
- Một thiết bị lỗi không chặn thiết bị khác. 404/410 thì xóa subscription.
- Tạo project test xUnit, vì repo chưa có.
- Đạt khi: `dotnet build` và `dotnet test` exit 0, có test cho thiết bị chết nằm giữa danh sách.

### Cổng 1: user nhận được push test trên iPhone thật
Chưa qua cổng này thì chưa làm T4, T6.

### T3. Sổ nợ backend - omp sonnet, sau T2
- Files: `backend/src/Application/Features/Transactions/`, `backend/src/API/Contracts/Transactions/`, `backend/tests/`
- Thêm `PayerMode` = 2; tạo, sửa, xóa theo đúng bảng nghiệp vụ, dùng chung một chỗ tính.
- `DeleteTransaction`: công thức dự phòng `-(total - debt)` sai, sửa thành `-debt`.
- `GetMonthlyStats`: `Income` bỏ mode 2. `DebtDecrease` chỉ tính mode 2, phần làm giảm số họ đang nợ mình: `max(0, Before) - max(0, After)`. Họ trả hộ mình (mode 1) chỉ là cấn nợ, không tính là đã trả.
- Đạt khi: có test tạo, sửa, xóa cho cả 3 mode, trả một phần, và tách dữ liệu giữa hai user.

### T4. Nhắc việc backend - omp sonnet, sau T3 và Cổng 1
- Files: `User.cs`, `PushSubscription.cs`, `backend/src/Persistence/`, `Features/Users/`, `Features/Push/`, `UsersController.cs`, `PushController.cs`, `Program.cs`, job nền mới
- **Migration 1:** setting và ngày gửi gần nhất trên `User`; ngôn ngữ (`vi`/`en`) trên `PushSubscription`.
- **Migration 2, sửa dữ liệu cũ:** giao dịch mode 1 có `Amount > 0` chuyển sang mode 2. Số dư ví không đổi.
- API đọc và lưu setting. Job quét mỗi 5 phút, tới giờ thì gửi, mỗi ngày tối đa một lần kể cả khi restart.
- Đạt khi: có test tới giờ, chưa tới giờ, đã gửi, đã ghi sổ, không còn nợ, đang tắt.

### T5. Sổ nợ giao diện - command-code flash, sau T3
- Files: `frontend/src/features/{transaction,debt,history}/`, `RecentHistoryPanel.tsx`, `i18n.ts`
- Form nhập có 3 nút. Màn hình trả nợ dùng mode 2 khi họ trả mình.
- Lịch sử hiển thị đúng mode 2 và giao dịch có số tiền 0.

### T6. Setting nhắc việc - command-code flash, sau T4 và T5
- Files: `frontend/src/features/{push,user}/`, `i18n.ts`
- Bật/tắt, giờ, và thứ trong tuần cho nhắc nợ; nằm trong card push ở `/profile`.

T5, T6 đạt khi: `tsc --noEmit`, `pnpm lint`, `pnpm build` exit 0, và đã thử thật trên trình duyệt.

## Thứ tự

```text
T1 (flash) ─┬─ Cổng 1 ──┐
T2 (omp) ───┘           ├─ T4 (omp) ── T6 (flash)
   └─ T3 (omp) ─────────┘
         └─ T5 (flash)
```

Tối đa 1 phiên omp và 1 phiên command-code, dùng lại cho các task sau.

## Luật cho thợ
- Theo `AGENTS.md` và design-system của phần mình làm. Chạy GitNexus `impact` trước khi sửa symbol.
- Giữ nguyên thay đổi chưa commit có sẵn. Không commit, không push.
- Viết migration nhưng không chạy vào DB thật. Không đọc hay in secret.

## Rủi ro
- Backend tắt thì không có nhắc.
- Mượn tiền mặt (mode 2) rồi tiêu, sau đó trả lại: chi bị tính hai lần. Chấp nhận ở bản này.
- T3 triển khai mà chưa chạy Migration 2: sửa giao dịch trả nợ cũ sẽ làm ví mất phần tiền đó. Phải triển khai cùng lúc.
- `API.exe` đang chạy sẽ khóa file khi build; cần tắt hoặc build ra thư mục khác.
- `Program.cs` tự chạy migration khi khởi động ở Development và Staging. Phải tắt `dotnet watch` trước khi làm T4, và chỉ khởi động lại backend khi đã đồng ý chạy migration.

## Ngoài phạm vi
Ngày hẹn theo người hoặc theo khoản, cảnh báo ví âm, push vượt giới hạn ngày, gửi thông báo cho người nợ, chạy offline.

## T7. Project rules and `docs/systemmd/` (added 2026-12-16, user request)

Source: RecipeHub `AGENTS.md` and `docs/systemmd/`. Starts after T4 to T6 are finished and verified, so the documents describe the final code. Worker: omp. Only documents change, no code.

### Principles
- Every statement is checked against this repo's code and names its source file. Nothing is copied from RecipeHub without that check.
- Short rules, no feature logs, plans, test results or copied API/schema lists.
- One home per rule. Existing canonical files are `docs/docs/backend/design-system.md` and `docs/docs/frontend/design-system.md`. Rules move into `systemmd`, and the old place becomes a link. Design tokens, typography and components stay in the frontend file, and `systemmd` links to it.
- Written in English, like the existing canonical files.

### Files in `docs/systemmd/`
- `README.md`: index and golden rules.
- `governance.md`: steps for a new feature, definition of done for frontend and backend, which file to update when a standard changes.
- `backend/01-architecture-layers.md`: API, Application, Domain, Persistence and their dependency direction.
- `backend/02-persistence-and-migrations.md`: EF migrations, naming, startup auto-migrate, safe data changes.
- `backend/03-api-and-errors.md`: routes, thin controllers, validation, error shape, user scope, OpenAPI/Scalar, trusted origins.
- `backend/04-ledger-rules.md`: the two payer modes (0 ToiTra, 1 PartnerTra), old mode 1 rows with a positive amount, what counts as spending, `TransactionLedger` as the only place for balance effects, UTC+7.
- `backend/05-push-and-reminders.md`: private payloads, dead subscriptions, one send per day, language per device.
- `frontend/01-architecture-and-folders.md`, `02-layout-and-navigation.md`, `03-design-system.md` (link and summary), `04-data-fetching-and-state.md`, `05-pwa-and-service-worker.md`.

### `AGENTS.md`, custom block only (never the GitNexus block)
- Read `AGENTS.md` and the relevant `docs/systemmd/` files before work; pass this on to subagents and workers.
- Keep `docs/systemmd/` lean; update it in the same change when a shared standard changes.
- UI is for people: no raw IDs, hashes or technical strings; use a clear fallback when data is missing.
- Plans and reports go in `docs/plans/<timestamp>-<name>/`.
- Keep OpenAPI/Scalar correct when endpoints change. Small focused commits. Build and test before claiming completion.
- Before a change to a database with data: backup, show the SQL, get approval.

### Not taken from RecipeHub
- DB First: this project uses EF migrations and applies them at startup. Switching is a separate project.
- Microservices, gateway, gRPC, Kafka, Redis, roles, mobile, AI image rules, Obsidian: not present here.
- CodeGraph: GitNexus does that job here.

### `RULES.md` (archived at the user's request, 2026-12-16)
- Moved to `docs/archived/RULES.md` with a "do not follow" note. Its ban on agent builds and tests no longer applies.
- Move its three still valid rules to `AGENTS.md` or `docs/systemmd/`: ask before installing a package, never delete configuration files, `snake_case` in the database and `PascalCase` in C#.
- Fix links to it in `docs/docs/DOCUMENTATION_INDEX.md` and `DOCUMENTATION_SUMMARY.md`. Leave `docs/done/` and `docs/plan/` as history.
- `CLAUDE.md` lacks the custom rules of `AGENTS.md`: add a short block after its GitNexus block telling Claude to read the custom block of `AGENTS.md` before any work. No `@AGENTS.md` import, because that would load the GitNexus block twice.

### Acceptance
- Every path, symbol and route named in `docs/systemmd/` exists in the repo. All links work.
- No rule is stated in two places. No secrets, personal data or tunnel addresses.
- GitNexus block of `AGENTS.md` and `CLAUDE.md` unchanged. No code files changed.
