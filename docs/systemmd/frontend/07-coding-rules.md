# Frontend: coding rules

These are the rules the current frontend follows. Tokens, palette, typography, component visuals, and the i18n mechanism live in [03-design-system.md](03-design-system.md) and the canonical [design-system.md](../../docs/frontend/design-system.md); do not duplicate them here. Folder placement is defined in [01-architecture-and-folders.md](01-architecture-and-folders.md), data flow in [04-data-fetching-and-state.md](04-data-fetching-and-state.md), and push behavior in [05-pwa-and-service-worker.md](05-pwa-and-service-worker.md). Language and copy requirements come from [AGENTS.md](../../../AGENTS.md).

## Naming and placement

- Pages live under `frontend/src/app` in `page.tsx` files, such as `frontend/src/app/(auth)/login/page.tsx`, and use a default export named after the route, such as `LoginPage`. Route folders use lowercase kebab-case (`quick-deduct`, `forgot-password`) and dynamic segments use brackets (`[id]`).
- Feature components use PascalCase names in `.tsx` files and named exports (`HistoryPageContainer`, `WalletForm`), hooks use `use` prefixed filenames such as `useWallets.ts` and `useReminderSettings.ts`, and API modules live in each feature's `api/` folder, for example `frontend/src/features/push/api/pushApi.ts` and `frontend/src/features/user/api/userApi.ts`.
- Keep feature code under `frontend/src/features` in the owning feature folder with the subfolders used by that feature: `api/`, `components/`, `hooks/`, `types/`, plus `model/` (`transaction`) and `utils/` (`auth`, `history`). Shared code moves to `frontend/src/components`, `context`, or `lib` only when two or more features need it. See [01-architecture-and-folders.md](01-architecture-and-folders.md) and the folder catalog in [06-page-and-feature-catalog.md](06-page-and-feature-catalog.md).
- Pages compose feature components instead of holding their markup; route-private UI stays next to the route, as with `frontend/src/app/(dashboard)/wallets/dashboard/components`.
- Every path and symbol mentioned in this file and in the catalog is checked against the current tree; run the file and folder checks in this file after moving code.

## Components and file size

- Keep new files focused. Split a section and its control into separate components when a file grows, as with `frontend/src/features/push/components/ReminderSettingsSection.tsx` and `ReminderToggle.tsx`; new component files in this area stay under 200 lines.
- Reuse `frontend/src/components/ui` primitives before writing markup: button, card, dialog, form, input, label, accordion, tabs, page-header, and sonner. Add a primitive with the shadcn CLI as described in `frontend/components.json`.
- Use `PageHeader` for page titles and descriptions, and put actions in its children slot (`frontend/src/app/(dashboard)/wallets/page.tsx`).
- Keep presentational route-private components small and data-free when possible; `DailyLimitCard` and `DebtsPanel` receive their data as props.
- Do not add a state library or a data-fetching library. React hooks, contexts, feature hooks, and refresh listeners are the pattern; see [04-data-fetching-and-state.md](04-data-fetching-and-state.md).

## Hooks and state

- Feature hooks own loading, error, and refetch behavior and call only feature `api` functions. Examples: `useWallets` in `frontend/src/features/wallet/hooks/useWallets.ts`, `useDebtPartners` in `frontend/src/features/debt/hooks/useDebtPartners.ts`, and `useReminderSettings` in `frontend/src/features/user/hooks/useReminderSettings.ts`.
- Use `useCallback` for stable event handlers and effects that depend on callbacks; clean up subscriptions and timers in effect returns. `usePushNotifications` cancels an in-flight language sync in its effect cleanup when dependencies change.
- Cross-feature refresh uses exported listeners and events instead of shared mutable stores: `triggerWalletsRefresh`, `triggerDebtPartnersRefresh`, `triggerHistoryRefresh`, and the window events `profileUpdated` and `privacy-change`. See [04-data-fetching-and-state.md](04-data-fetching-and-state.md).
- Keep URL-driven UI state in a dedicated hook, as with `useHistoryQueryState` in `frontend/src/features/history/hooks/useHistoryQueryState.ts`.
- Add `"use client"` to hook and component files when they use React state, effects, browser APIs, event handlers, Next navigation hooks, or context hooks.
- On a phone hard load `ResponsiveSwitch` mounts the desktop tree first during hydration. Effects in desktop bodies with side effects (redirects, writes, toasts) must check `window.matchMedia('(min-width: 768px)').matches` first.
  Source: `frontend/src/app/(dashboard)/partners/[id]/page.tsx`

## Forms and validation

- Forms use React Hook Form with `zodResolver` and `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, and `FormMessage` from `frontend/src/components/ui/form.tsx` (`LoginForm`, `TransferForm`, `WalletForm`).
- Define validation schemas close to the form or in the feature `model` / `types` folder; map Zod and server field errors back to form fields and show them with `FormMessage` or inline error text.
- Disable submit controls while submitting, show progress wording from i18n, and use Sonner toasts for success and general failures. Keep the draft values after a failed save, as `ReminderSettingsSection` does through `useReminderSettings`.
- Use `parseErrorResponse` from `frontend/src/features/auth/utils/errorParser.ts` for structured API errors and field mapping.
- Numeric money inputs accept digits only, strip commas on change, and format with `toLocaleString("en-US")`; use `handleNumericKeyDown` from `frontend/src/lib/utils/numericInput.ts`.
- Mobile login and register screens reuse the desktop Zod schemas (`createLoginSchema`, `createRegisterSchema`) and error mapping through `useMobileAuthForm` in `frontend/src/app/(auth)/_mobile/useMobileAuthForm.ts`. The register screen shows the same four requirement chips as the desktop form; the length chip says 6+ and requires 6 characters, matching `createRegisterSchema` in `frontend/src/features/auth/types/auth.ts`.

## Loading, empty, and error states

- Every async surface renders a loading state, an empty state when it has a list, and an error state that says what failed and offers a next action or retry. `frontend/src/app/(dashboard)/wallets/page.tsx` shows pulse cards, an error card with `refetch`, and `EmptyState`; `HistoryList` has loading, error, and no-transactions states.
- When an error is confined to one section, keep the rest of the page usable. `ReminderSettingsSection` renders its own load error and retry inside the push card without taking down the push controls.
- Mutations report outcomes with toasts and keep forms open on failure so the user can correct them.

## Copy, money, and dates

- All user-facing copy comes from `frontend/src/lib/i18n.ts` through `useLanguage()` in both `vi` and `en`; never leave a JSX literal for user copy. New strings must be added to both dictionaries and must use correct Vietnamese accents with no em or en dashes. See [03-design-system.md](03-design-system.md) and [AGENTS.md](../../../AGENTS.md).
- Money always uses a comma as the thousands separator in both languages. Desktop uses `formatVnd` from `frontend/src/lib/utils.ts` for displayed amounts, and `toLocaleString("en-US")` for formatted input values. This rule is recorded in [03-design-system.md](03-design-system.md).
- Mobile money exception: lists use bare comma numbers from `useMobileAmount().plain`, while heroes, detail totals and big entry amounts (`BigAmount`) use comma numbers plus `đ` from `useMobileAmount().withCurrency` or `t.mobile.common.currency`. See [03-design-system.md](03-design-system.md).
- Dates use `dateLocale` from `useLanguage()` (`localeDateTags` maps `vi` to `vi-VN` and `en` to `en-US` in `frontend/src/lib/i18n.ts`). Do not use `vi-VN` for money formatting; the date locale is the only remaining `vi-VN` tag.
- Mobile transaction editing (`frontend/src/app/(dashboard)/history/_mobile/MobileEditTransactionSheet.tsx`) uses a native `datetime-local` input to keep the time of day, matching desktop `EditTransactionDialog`; `useMobileTransaction` sends the local value as an ISO timestamp.
- Money inputs format with `toLocaleString("en-US")`; `AmountInput`, `DebtAmountInput`, and the daily limit input in `frontend/src/app/(dashboard)/profile/page.tsx` are the current examples.

## Accessibility

- Every input has a visible label or accessible name; icon-only controls use `aria-label` (`frontend/src/app/(dashboard)/layout.tsx`, `HistoryFilters`).
- Use native buttons and controls for keyboard support and visible focus styles from `frontend/src/app/globals.css` (`focus-visible` brand yellow outlines).
- On/off controls expose state. `frontend/src/features/push/components/ReminderToggle.tsx` uses `role="switch"`, `aria-checked`, `aria-labelledby`, and `aria-describedby` on a native `button`.
- Interactive targets should be at least 44px. New controls use `h-11`, `min-h-11`, or `h-12`; on/off switches use `h-11 w-12`. Status is communicated with text or shape as well as color (the On/Off badge and amount labels).
- Layouts must avoid horizontal scroll at 375px; use `grid-cols-1` and `sm:` breakpoints as in `ReminderSettingsSection.tsx` and the responsive dashboard shell.
- Keep motion between 150 and 300ms and respect reduced-motion rules from the canonical design system in [design-system.md](../../docs/frontend/design-system.md).

## Before finishing

- Run `pnpm exec tsc --noEmit` in `frontend` and `pnpm exec eslint` on every changed file. If unrelated legacy errors already exist, do not add new ones; report the remaining old errors.
- Run `node --check public/sw.js` after changing the service worker.
- Do not run `pnpm build` while a dev server is using the workspace; run `pnpm build` in a clean state when the change is ready. Never stop a running dev server unless the task explicitly allows it.
- Check both `vi` and `en` dictionaries for new copy, check 375px layout when touching responsive UI, and verify every path and symbol you add to docs exists.
- Project-wide rules and GitNexus checks remain in [AGENTS.md](../../../AGENTS.md), and the feature workflow is in [../governance.md](../governance.md).

## Short real example

`frontend/src/features/push/components/ReminderSettingsSection.tsx` gets loading, draft, dirty, save, and retry state from `useReminderSettings` in `frontend/src/features/user/hooks/useReminderSettings.ts`. That hook calls `getReminderSettings` and `updateReminderSettings` in `frontend/src/features/user/api/userApi.ts`, which use `apiFetch`. The section renders copy through `useLanguage()`, shows a retry panel when loading fails, and calls `toast.success` or `toast.error` around `save()`. Its switch is a real accessible control from `ReminderToggle`:

```tsx
<button
  type="button"
  role="switch"
  aria-checked={checked}
  aria-labelledby={labelId}
  aria-describedby={descriptionId}
  disabled={disabled}
  onClick={() => onChange(!checked)}
>
```

## Known gaps

- Large legacy files do not follow the size guidance: `frontend/src/lib/i18n.ts` (about 3070 lines), `frontend/src/app/(dashboard)/layout.tsx` (about 390), and `frontend/src/app/(dashboard)/profile/page.tsx` (about 455).
- Hard-coded copy still appears in `frontend/src/app/(dashboard)/workspace/page.tsx` (`tabMap`), `frontend/src/features/history/components/TransactionDetail/NoteCard.tsx` (`Note`), `frontend/src/features/history/components/TransactionDetail/EditTransactionDialog.tsx` (`Cancel`), validation messages in `frontend/src/features/wallet/components/WalletForm.tsx`, and validation messages in `frontend/src/features/transaction/model/quickDeduct.ts`.
- `frontend/src/features/home/components/ContactForm.tsx` is a stub that prevents submission and logs `Form submitted`; it has no API, loading, or error handling.
- `frontend/src/features/transactions` and `frontend/src/features/auth/hooks` are empty, and `frontend/src/features/workspace`, `DebtPartnerList.tsx`, `AttachWalletModal.tsx`, and `MonthlyChart.tsx` are not imported by active routes.
- Some legacy pages call feature API functions directly instead of going through a feature component and hook, for example `frontend/src/app/(dashboard)/profile/page.tsx`, `frontend/src/app/(dashboard)/wallets/page.tsx`, and `frontend/src/app/(dashboard)/wallets/dashboard/page.tsx`.
- Auth layout and landing still use inline hex colors (`#FFFBEB`, `#FFFDF5`) instead of theme tokens, as noted in [03-design-system.md](03-design-system.md).
- No frontend test runner or test files exist; `frontend/package.json` has dev, build, start, and eslint scripts only.
