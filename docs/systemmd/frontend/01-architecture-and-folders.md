# Frontend: architecture and folders

Next.js 16 App Router, React, TypeScript, Tailwind. Code lives in `frontend/src`. The full file and feature catalog is in [06-page-and-feature-catalog.md](06-page-and-feature-catalog.md), coding conventions are in [07-coding-rules.md](07-coding-rules.md), and routes are listed in [02-layout-and-navigation.md](02-layout-and-navigation.md).

## Real folder tree

The tree shows every folder and the main entry files under `frontend/src`. Leaf component files are cataloged with counts and purpose in [06-page-and-feature-catalog.md](06-page-and-feature-catalog.md). Empty folders are shown explicitly.

```text
frontend/src/
├─ app/
│  ├─ layout.tsx, page.tsx, manifest.ts, globals.css, favicon.ico, icon.png
│  ├─ (auth)/
│  │  ├─ layout.tsx
│  │  ├─ login/page.tsx
│  │  ├─ register/page.tsx
│  │  ├─ forgot-password/page.tsx
│  │  └─ reset-password/page.tsx
│  └─ (dashboard)/
│     ├─ layout.tsx
│     ├─ page.tsx
│     ├─ dashboard/page.tsx
│     ├─ quick-deduct/page.tsx
│     ├─ wallets/
│     │  ├─ page.tsx
│     │  ├─ [id]/page.tsx
│     │  └─ dashboard/
│     │     ├─ page.tsx
│     │     └─ components/ (DailyLimitCard, MonthlyChart, RecentHistoryPanel, SpendingChart, StatsCards, SummaryCards, WalletsPanel, index.ts)
│     ├─ wallet/page.tsx
│     ├─ workspace/page.tsx
│     ├─ history/
│     │  ├─ page.tsx
│     │  └─ [id]/page.tsx
│     ├─ partners/page.tsx
│     ├─ transfer/page.tsx
│     ├─ help/page.tsx
│     └─ profile/page.tsx
├─ components/
│  ├─ Providers.tsx
│  └─ ui/ (accordion.tsx, button.tsx, card.tsx, dialog.tsx, form.tsx, input.tsx, label.tsx, page-header.tsx, sonner.tsx, tabs.tsx)
├─ context/
│  ├─ LanguageContext.tsx
│  └─ PrivacyContext.tsx
├─ features/
│  ├─ README.md
│  ├─ auth/
│  │  ├─ api/auth.ts
│  │  ├─ components/ (LoginForm, RegisterForm, RootAuthGate)
│  │  ├─ hooks/ (empty)
│  │  ├─ types/auth.ts
│  │  └─ utils/errorParser.ts
│  ├─ debt/
│  │  ├─ api/debtPartners.ts
│  │  ├─ components/ (DebtPartnerForm, DebtPartnerList, HybridBalanceInput, PartnerMoneyDialog, PartnerNameDialog, PartnerRepaymentDialog)
│  │  ├─ hooks/useDebtPartners.ts
│  │  └─ types/debtPartner.ts
│  ├─ history/
│  │  ├─ api/history.ts
│  │  ├─ components/ (HistoryPageContainer, HistoryFilters, HistoryList, HistoryRow, TransactionDetailPage, TransactionDetail/ with 10 files)
│  │  ├─ hooks/useHistoryQueryState.ts
│  │  ├─ types/history.ts
│  │  └─ utils/ (historyAmount.ts, historyKind.ts)
│  ├─ home/
│  │  └─ components/ (HeroSection, ValuePropsSection, UseCaseCardsSection, WorkflowSection, TrustAndTestimonials, CTAFooterSection, ContactForm, workflow-mocks/ with 5 files)
│  ├─ push/
│  │  ├─ api/pushApi.ts
│  │  ├─ components/ (PushSettingsCard, ReminderSettingsSection, ReminderToggle)
│  │  └─ hooks/usePushNotifications.ts
│  ├─ transaction/
│  │  ├─ api/transactions.ts
│  │  ├─ components/ (QuickDebtForm, AdjustmentForm, QuickDebt/ with 8 files)
│  │  ├─ hooks/useTransactionSubmit.ts, index.ts
│  │  ├─ model/ (quickDeduct.ts, adjustment.ts, index.ts)
│  │  └─ types/transaction.ts
│  ├─ transactions/
│  │  ├─ components/ (empty)
│  │  ├─ hooks/ (empty)
│  │  └─ types/ (empty)
│  ├─ transfers/
│  │  ├─ api/transfers.ts
│  │  ├─ components/ (TransferForm, AmountInputField, NoteInputField, SelectedWalletBalance, TransferFormActions, WalletBalancePanel, WalletSelectField)
│  │  └─ types/ (transfer.ts, transferForm.ts)
│  ├─ user/
│  │  ├─ api/userApi.ts
│  │  └─ hooks/useReminderSettings.ts
│  ├─ wallet/
│  │  ├─ api/wallets.ts
│  │  ├─ components/ (WalletForm, WalletList, AttachWalletModal, DetachWalletModal, WalletDetail/ with 5 files, WalletsPage/ with 6 files)
│  │  ├─ hooks/useWallets.ts
│  │  └─ types/wallet.ts
│  └─ workspace/
│     ├─ components/ (DebtPartnersTabContent, WalletsTabContent)
│     └─ index.ts
├─ hooks/ (empty)
├─ lib/
│  ├─ apiClient.ts
│  ├─ i18n.ts
│  ├─ utils.ts
│  └─ utils/numericInput.ts
└─ types/ (empty)
```

## What belongs in each folder

- `app/`: Next.js route files, layouts, metadata routes (`manifest.ts`), route groups, and route-private components such as `app/(dashboard)/wallets/dashboard/components`. Pages compose feature components and route-private pieces. Do not put feature API modules, shared primitives, or domain stores here. Route-private components must not be imported by feature modules.
- Each feature folder under `frontend/src/features` holds feature UI, hooks, API wrappers, models, types, and utilities. Every feature keeps its own pieces in `api/`, `components/`, `hooks/`, `types/`, plus `model/` and `utils/` where used. Do not define routes here, do not call `fetch` directly in components, and do not put code used by two or more features here without moving it to shared code.
- `components/`: shared UI used across features. `components/ui` contains shadcn-style primitives; `components/Providers.tsx` composes app-level providers. Do not put feature-specific data fetching, domain logic, or route behavior here.
- `context/`: app-wide React contexts (`LanguageContext`, `PrivacyContext`) and their hooks. Use for cross-route client state that every feature needs; do not put API clients or feature-specific forms here.
- `hooks/`: shared cross-feature hooks. It is empty now; feature hooks live in each feature's `hooks/` folder.
- `lib/`: framework-level shared modules: `apiClient.ts`, `i18n.ts`, `utils.ts`, and `utils/numericInput.ts`. Use for clients, formatters, dictionaries, and helpers; must not contain JSX or import features or route files.
- `types/`: shared cross-feature TypeScript declarations. It is empty now; feature DTOs and enums live in feature `types` files, with one shared `PayerMode` enum re-exported by `history/types/history.ts`.

## Allowed import direction

- `app/*` can import from `features/*`, `components/*`, `context/*`, `lib/*`, and route-private `app` files. App pages are the only place that should compose multiple feature modules for a route.
- `features/*` can import shared `components/*`, `context/*`, `lib/*`, and other feature modules through their exported files. It must not import `app/*`; no feature currently does.
- Shared `components/*`, `context/*`, `lib/*`, `hooks/`, and `types/` can import only other shared/lib modules. They must not import `features/*` or `app/*`; no shared file currently imports a feature.
- Inside a feature the convention is `types`/`model`/`utils` (pure code) <- `api` (calls `lib/apiClient` and types) <- `hooks` (API plus React state) <- `components` (hooks, types, shared UI, context). Feature files use relative imports for their own pieces, and import another feature through the `@/` alias, as `ReminderSettingsSection.tsx` imports `@/features/user/hooks/useReminderSettings`.
- Cross-feature imports are explicit and currently exist in these directions: `debt` imports `auth`, `history`, `transaction`, `wallet`; `history` imports `debt`, `transaction`, `wallet`; `push` imports `auth`, `user`; `transaction` imports `auth`, `debt`, `history`, `wallet`; `transfers` imports `auth`, `transaction`; `wallet` imports `auth`, `transaction`; `workspace` imports `debt`, `wallet`; `auth`, `home`, and `user` import only shared folders. There is no lint rule enforcing this graph, and the current graph contains feature-level cycles among `debt`, `history`, `transaction`, and `wallet`; keep new edges explicit and check [06-page-and-feature-catalog.md](06-page-and-feature-catalog.md) before adding one.

## How a page reaches the API

The normal chain is:

```text
frontend/src/app/(dashboard)/quick-deduct/page.tsx
  -> frontend/src/features/transaction/components/QuickDebtForm.tsx
    -> frontend/src/features/transaction/hooks/useTransactionSubmit.ts
      -> frontend/src/features/transaction/api/transactions.ts
        -> frontend/src/lib/apiClient.ts (`apiFetch`)
          -> fetch(API_URL + path, { method, body, headers, credentials })
```

`apiFetch` prefixes `NEXT_PUBLIC_API_URL`, adds `Content-Type` and the bearer token from `localStorage`, sends `credentials: "include"`, and retries once through `POST /api/auth/refresh` on a 401 before redirecting to `/login`. Feature `api` modules call `handleApiError` or `parseErrorResponse` for error bodies. Auth endpoints in `features/auth/api/auth.ts` use raw `fetch` with the same base URL because they are the endpoints that establish the session.

Some pages call a feature API function directly for page-owned settings or reads instead of going through a component hook: `profile/page.tsx` calls `userApi`, `wallets/page.tsx` and `wallets/[id]/page.tsx` call `getUserPreferences`, `partners/page.tsx` calls `getUserPreferences` and `updateDefaultPartner`, `wallets/dashboard/page.tsx` calls history and daily-limit APIs, and `TransactionDetailPage.tsx` calls `getDebtPartners`. Those are explicit exceptions in the current code; see [07-coding-rules.md](07-coding-rules.md) under Known gaps. Cross-feature UI refresh uses exported listener functions (`triggerWalletsRefresh`, `triggerDebtPartnersRefresh`, `triggerHistoryRefresh`) rather than direct API calls from other features.

## Providers and layout order

1. `frontend/src/app/layout.tsx` is the root server layout. It loads Patrick Hand and Quicksand through `next/font/google`, imports `globals.css`, keeps the metadata and manifest metadata, and renders `<Providers>{children}</Providers>`.
2. `frontend/src/components/Providers.tsx` is a client component that wraps children in `LanguageProvider` from `frontend/src/context/LanguageContext.tsx`. That is the outermost provider.
3. `frontend/src/app/(dashboard)/layout.tsx` adds `PrivacyProvider` from `frontend/src/context/PrivacyContext.tsx` around `DashboardLayoutContent`, which renders the sidebar, mobile navigation, and a `Toaster` from `components/ui/sonner.tsx`. It also runs the profile load, 60-second profile check, and sign-out flow.
4. `frontend/src/app/(auth)/layout.tsx` renders the auth shell and its own `Toaster`. The landing page `frontend/src/app/page.tsx` uses only the root layout.

Effective order for a dashboard page: root layout -> `Providers` -> `LanguageProvider` -> dashboard layout -> `PrivacyProvider` -> `DashboardLayoutContent` -> page. For an auth page: root layout -> `Providers` -> `LanguageProvider` -> auth layout -> page.

## Client components and why

At this snapshot, 93 of 151 `.ts` and `.tsx` files under `frontend/src` start with `"use client"`, and 58 do not.

- Client files are required when a module uses React hooks, state, effects, refs, event handlers, browser APIs (`localStorage`, `navigator.serviceWorker`, `PushManager`, `Notification`, `window`), Next navigation hooks (`useRouter`, `usePathname`, `useSearchParams`, `useParams`), context hooks (`useLanguage`, `usePrivacy`), or client-only toast calls. That covers both route-group layouts, `Providers`, both contexts, the interactive route pages, feature components that hold state or handlers, hooks such as `useWallets`, `useDebtPartners`, `usePushNotifications`, `useHistoryQueryState`, `useReminderSettings`, and `useTransactionSubmit`, client UI primitives (`accordion`, `dialog`, `form`, `label`, `sonner`, `tabs`), and interactive feature components such as `LoginForm`, `QuickDebtForm`, `TransferForm`, `ReminderSettingsSection`.
- Files imported only by a client component inherit the client boundary and may omit the directive. Examples are `DebtDialog`, `NoteCard`, `DeleteTransactionDialog`, `PayerModeToggle`, `FormSubmitButton`, `WalletSelectField`, and route-private dashboard components such as `SpendingChart` and `RecentHistoryPanel`. They can use hooks and handlers because a client parent imports them.
- Non-client files are server-capable or pure: `app/layout.tsx`, `app/page.tsx`, `app/manifest.ts`, the redirect `app/(dashboard)/page.tsx`, API modules, types, models, utils, barrel `index.ts` files, presentational UI primitives (`button`, `card`, `input`, `page-header`), and route-private presentational components such as `DailyLimitCard` and `WalletsPanel`. Keep new pure modules free of client directives unless they use browser or React client APIs.

## Conventions

- Import alias `@/*` maps to `frontend/src/*`. Use it for cross-folder imports; use relative imports inside one feature.
  Source: `frontend/tsconfig.json`
- Components are PascalCase `.tsx` files (`WalletForm.tsx`); hooks are `useXxx.ts`; API modules are `auth.ts`, `userApi.ts`, `pushApi.ts` (camelCase or plain name).
  Source: `frontend/src/features/wallet/hooks/useWallets.ts`, `frontend/src/features/push/api/pushApi.ts`
- Package manager is pnpm; lint config is `frontend/eslint.config.mjs`. Build output is `standalone`.
  Source: `frontend/pnpm-lock.yaml`, `frontend/next.config.ts`

## Known gaps

- Very large files: `frontend/src/lib/i18n.ts` (about 2470 lines, both dictionaries), `frontend/src/app/(dashboard)/layout.tsx` (about 600), `frontend/src/app/(dashboard)/profile/page.tsx` (about 480).
- `frontend/src/features/transactions` and `frontend/src/features/transaction` coexist; `transactions` is empty and unused. `features/workspace` is unused, `features/auth/hooks` is empty, and `frontend/src/hooks` and `frontend/src/types` are empty.
- The unused or legacy modules are listed with the features in [06-page-and-feature-catalog.md](06-page-and-feature-catalog.md); `DebtPartnerList.tsx`, `AttachWalletModal.tsx`, and `MonthlyChart.tsx` are not imported by active routes.
- There are no test files and no test runner dependency under `frontend/src` or `frontend/package.json`.
