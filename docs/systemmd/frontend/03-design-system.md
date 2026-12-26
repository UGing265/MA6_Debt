# Frontend: design system and i18n

## Canonical rules

- Tokens, typography, palette and component rules live in [design-system.md](../../docs/frontend/design-system.md). Do not restate them elsewhere.
- Language and UI copy rule: see [AGENTS.md](../../../AGENTS.md), section "Language and UI copy".

## Shared primitives

- Use primitives from `frontend/src/components/ui` before writing new markup: `accordion`, `button`, `card`, `dialog`, `form`, `input`, `label`, `page-header`, `sonner`, `tabs`.
  Source: `frontend/src/components/ui/button.tsx`, `frontend/src/components/ui/page-header.tsx`
- Mobile presentational primitives live in `frontend/src/components/mobile`: `ActionSheet`, `BigAmount`, `BottomSheet`, `Keypad`, `MobileChips`, `MobileGroup`, `MobileHeaderBar`, `MobileHero`, `MobileListRow`, `MobileSearchField`, `MobileSwitchRow`, `MobileTextField`, `MobileValueRow`, and `ResponsiveSwitch`.
  Source: `frontend/src/components/mobile/ResponsiveSwitch.tsx`
- Mobile color and motion tokens (`amber-ink`, `amber-ring`, `money-green`, `paper-chip`, `paper-line`, `note-yellow-soft`, `mint-soft`, `animate-mobile-*`, `ease-sheet`) live in `frontend/src/app/globals.css`.
  Source: `frontend/src/app/globals.css`
- Mobile money display exception: mobile lists use `plain` from `useMobileAmount` (bare comma numbers), and heroes, detail totals and big entry amounts (`BigAmount`) use `withCurrency` or `t.mobile.common.currency` (`đ`); desktop keeps `formatVnd`.
  Source: `frontend/src/hooks/useMobileAmount.ts`, `frontend/src/components/mobile/BigAmount.tsx`
- Primitives are added with the shadcn CLI. Config: style `new-york`, Tailwind v4 (empty `tailwind.config`), CSS file `src/app/globals.css`, icons `lucide`, aliases `@/components`, `@/components/ui`, `@/lib`, `@/hooks`.
  Source: `frontend/components.json`
- Class merging helper is `cn` in `frontend/src/lib/utils.ts`.
- Money always uses a comma as thousands separator in both languages. On desktop, displayed amounts use `formatVnd` in `frontend/src/lib/utils.ts`; mobile follows the exception above and is consumed through `useMobileAmount`.
- Toasts use `sonner` through the shared `Toaster` in `frontend/src/components/ui/sonner.tsx`, mounted once in the auth, dashboard and admin layouts with no props. It is always light: a white pill with a 28px icon badge, at the top below the safe area on phones and top right below the top bar on desktop. NEVER mount the raw `sonner` Toaster.
  Source: `frontend/src/components/ui/sonner.tsx`, `frontend/src/app/(auth)/layout.tsx`
- Fonts (Patrick Hand, Quicksand) are loaded as CSS variables in the root layout.
  Source: `frontend/src/app/layout.tsx`

## Mobile sheet sizes

The quick entry sheet (center nav button) was tuned on real phones. Change these numbers together, not one by one.

| Part | Size | Where |
|---|---|---|
| Quick entry sheet height | `90dvh` on every phone (`BottomSheet tall`); other sheets fit their content up to `94dvh` | `components/mobile/BottomSheet.tsx` |
| Drag handle | bar 64 x 6px, touch zone about 34px tall; drag down over 90px closes, drag up rubber-bands at most 24px | `components/mobile/BottomSheet.tsx` |
| Amount area | grows with spare room, at most 144px tall including the number, at least 16px above and below | `quick-entry/QuickEntryForm.tsx` |
| Memo box | multi-line, 80px to 128px tall, shares spare room with the amount area; Enter closes the keyboard | `quick-entry/QuickEntryForm.tsx` |
| Leftover room | once amount and memo hit their caps, the rest sits between the memo and the keypad | |
| Keypad keys | 56px tall; 44px when the screen is under 700px tall (same 700px breakpoint for the save button, mode cells and `BigAmount`) | `components/mobile/Keypad.tsx` |

## i18n mechanism

- Supported locales are `vi` and `en`; default is `vi`. Typed dictionaries `vi` and `en` plus `dictionaries`, `isLocale`, `localeStorageKey` (`ma6-debt.locale`) are in one file. `en` is typed from `vi`, so a missing key fails type checking.
  Source: `frontend/src/lib/i18n.ts`
- `LanguageProvider` and `useLanguage()` expose `locale`, `setLocale`, `t` (current dictionary) and `dateLocale`. The choice is persisted in `localStorage`. `useLanguage()` throws outside the provider.
  Source: `frontend/src/context/LanguageContext.tsx`
- Components read copy as `t.<area>.<key>`; never hard-code user-facing strings. New copy needs both `vi` and `en` entries.
  Source: `frontend/src/app/(auth)/layout.tsx` (`t.auth.layout.tagline`)
- The Vietnamese label for "partner" stays "đối tác" (for example `setDefaultPartner`, `failedToSavePartner`).
  Source: `frontend/src/lib/i18n.ts`
- Locale is also sent to the backend on push subscribe, see [05-pwa-and-service-worker.md](05-pwa-and-service-worker.md).

## Adding UI

- Reuse a `ui` primitive first; if none fits, add it with the shadcn CLI rather than hand-copying.
- Page titles use `PageHeader`.
  Source: `frontend/src/components/ui/page-header.tsx`, `frontend/src/app/(dashboard)/history/page.tsx`
- Interactive copy comes from `useLanguage()`, never from literals in JSX.

## Known gaps

- Several pages still hold English or inline literals: `frontend/src/app/(dashboard)/workspace/page.tsx` uses a hard-coded `tabMap`, and `frontend/src/features/auth/utils/errorParser.ts` has English `FIELD_NAME_MAP` labels.
- Auth layout and landing use inline hex colours (`#FFFBEB`) instead of tokens.
