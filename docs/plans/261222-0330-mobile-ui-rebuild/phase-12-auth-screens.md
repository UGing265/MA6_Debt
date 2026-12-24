# Phase 12: Auth screens (login, register, forgot, reset)

## Overview
- Worker: **omp**. Effort 4h. Depends 02 (runs last in omp lane). Mockup: `missing-screens.html` frames 1-4.

## Read first
`frontend/src/app/(auth)/layout.tsx` (logo, tagline, centred card, Toaster), `login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`, `features/auth/components/LoginForm.tsx`, `RegisterForm.tsx`, `features/auth/api/auth.ts`, `utils/errorParser.ts`, `build-missing-screens.js` lines 9-38 and CSS `.auth .brand .fl .in .eye .link .alt .rules .notice .err`.

## Technique for auth
Auth pages are the first screen on a phone (hard load), so the auth layout chrome uses CSS (no flash): DESKTOP IMPACT (neutral) = layout wrapper classes become `md:`-prefixed (logo/tagline `hidden md:flex`, card styles `md:...`), mobile gets plain cream full-height. Page bodies use `ResponsiveSwitch`.
Mobile forms are NEW presentational components that call the same auth API functions and the same validation/error mapping as the desktop forms (desktop forms untouched).

## Owned files
Create:
- `frontend/src/app/(auth)/_mobile/MobileAuthFrame.tsx`: optional header (back + title), scroll body, sticky foot (primary button + alt link), safe areas.
- `frontend/src/app/(auth)/_mobile/useMobileAuthText.ts` only if needed to shorten key lookups (else skip, YAGNI).
- `frontend/src/app/(auth)/login/_mobile/MobileLoginScreen.tsx`: brand block (yellow "M" tile from logo or `/MA6.png`, `greeting`, `loginLead`), username + password (eye) fields, Quên mật khẩu link (right), Đăng nhập button, "Chưa có tài khoản? Đăng ký"; same submit flow, token storage and redirect as `LoginForm`.
- `frontend/src/app/(auth)/register/_mobile/MobileRegisterScreen.tsx`: header "Tạo tài khoản" + back; name, username, email, password; rule chips (8 ký tự, chữ thường, chữ hoa, số) turn green live (same rule functions as `RegisterForm`); submit disabled until valid; same API + success toast + redirect.
- `frontend/src/app/(auth)/forgot-password/_mobile/MobileForgotScreen.tsx`: header back; lead text; one field (label per Q9, default desktop label "username or email"); after success inline green notice (`sentTitle`, `sentSub`) and button becomes "Gửi lại"; error inline.
- `frontend/src/app/(auth)/reset-password/_mobile/MobileResetScreen.tsx`: header "Mật khẩu mới"; new + confirm fields; mismatch error inline, button disabled; ADDED invalid-token state and success state with redirect / login now (desktop parity).
Modify:
- `frontend/src/app/(auth)/layout.tsx`: md-prefix chrome classes (DESKTOP IMPACT, neutral), keep Toaster.
- 4 auth `page.tsx`: rename defaults to `...DesktopPage`, new default `ResponsiveSwitch` (keep any Suspense for `useSearchParams` in reset).

## i18n keys used
Existing `t.auth.*` for all labels, placeholders, rules, errors; `t.mobile.auth.*` for mockup-only lines.

## Acceptance criteria
- Login, register, forgot, reset fully work at 375px (real API), password eye toggles, live rule chips.
- Auth at 1280px pixel-identical (compare baseline incl. layout chrome).
- No flash of the desktop card on phone hard load.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint "src/app/(auth)"`

## Risks
Medium: auth layout class edit is the only real desktop class change; baseline compare mandatory. Rollback: revert layout + 4 pages.
