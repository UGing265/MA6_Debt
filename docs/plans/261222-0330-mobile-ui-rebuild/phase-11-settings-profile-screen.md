# Phase 11: Settings screen (/profile)

## Overview
- Worker: **omp**. Effort 4.5h. Depends 03 (runs after 10 in the omp lane).
- Desktop `profile/page.tsx` (~480 lines) keeps its inline logic untouched; mobile calls the same API functions and hooks directly.

## Read first
`frontend/src/app/(dashboard)/profile/page.tsx` (profile load/save, password dialog payload and validation, language, privacy, daily limit toggle/amount/save), `features/user/api/userApi.ts`, `features/user/hooks/useReminderSettings.ts`, `features/push/hooks/usePushNotifications.ts`, `features/push/components/PushSettingsCard.tsx`, `ReminderSettingsSection.tsx` (time + weekday fields, notes), `context/LanguageContext.tsx` (`setLocale`), `context/PrivacyContext.tsx`, dashboard layout sign-out handler (`logout` + `router.replace("/login")`), mockup `app.js` `pages.profile`, `sw`, `line`. Memory note: only debt + log reminders exist; amounts are sensitive. Parity rows "Settings".

## Owned files
Create in `frontend/src/app/(dashboard)/profile/_mobile/`:
- `MobileSettingsScreen.tsx`: header Cài đặt; composes groups below + sign-out group (red row, mirror layout sign-out).
- `MobileAccountGroup.tsx`: ADDED display name row (sidebar greeting parity), Tên dùng, Email (Chưa có fallback), ADDED Tham gia từ (date via `dateLocale`), Mật khẩu "Đổi"; username/email rows open `MobileFieldSheet` (ADDED); password row opens `MobilePasswordSheet` (ADDED).
- `MobileFieldSheet.tsx`: one `MobileTextField` + Lưu; saves profile via the same API call as desktop account save; dispatches `profileUpdated` like desktop.
- `MobilePasswordSheet.tsx`: current / new / confirm fields (password eyes), mismatch error, same API + validation as desktop dialog.
- `MobilePrivacyGroup.tsx`: Ngôn ngữ row -> action sheet Tiếng Việt / English (`setLocale`); Che số tiền switch (`setHideAmount`); Giới hạn ngày switch (same toggle call as desktop) + ADDED "Mức giới hạn" value row -> `MobileLimitSheet`.
- `MobileLimitSheet.tsx`: `BigAmount` + `Keypad` + Lưu; same save call and validation as desktop daily limit.
- `MobileNotificationsGroup.tsx`: push switch (`usePushNotifications`; disabled with sub text when unsupported or permission blocked), ADDED "Gửi thử thông báo" row; Nhắc ghi sổ switch + ADDED Giờ row (native `input type="time"`); Nhắc nợ switch + ADDED Thứ row (action sheet weekdays) + Giờ row; footer notes `timeNote`, `deviceHint` (existing keys `t.profile.push.reminders.*`); load error + retry; save through `useReminderSettings` exactly like `ReminderSettingsSection` (draft + save, keep draft on failure).
Modify:
- `frontend/src/app/(dashboard)/profile/page.tsx`: rename default to `ProfileDesktopPage` (unchanged body), new default `ResponsiveSwitch` (wrapper only, DESKTOP IMPACT).

## i18n keys used
`t.mobile.profile.*`, existing `t.profile.push.*`, `t.profile.push.reminders.*`, `t.profile.toast.*`.

## Acceptance criteria
- Every Settings parity row works at 375px against the same endpoints as desktop.
- Privacy/language changes apply app-wide instantly (context).
- Desktop `/profile` pixel-identical. Each file < 200 lines.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(dashboard)/profile"`

## Risks
Reminder save semantics (draft vs immediate) differ from mockup switches: follow existing hook (draft + auto-save on toggle if hook supports it; otherwise show Lưu in group footer). Rollback: revert page file.
