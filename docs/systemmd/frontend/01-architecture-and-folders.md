# Frontend: architecture and folders

Next.js 16 App Router, React, TypeScript, Tailwind. Code lives in `frontend/src`.

## App Router

- Routes live in `frontend/src/app`. Two route groups: `(auth)` (login, register, password pages) and `(dashboard)` (the signed-in shell).
  Source: `frontend/src/app/(auth)/layout.tsx`, `frontend/src/app/(dashboard)/layout.tsx`
- `app/page.tsx` is the public landing page, wrapped in `RootAuthGate`. Route list: [02-layout-and-navigation.md](02-layout-and-navigation.md).
  Source: `frontend/src/app/page.tsx`
- Root layout loads fonts and mounts `Providers` (language context).
  Source: `frontend/src/app/layout.tsx`, `frontend/src/components/Providers.tsx`
- Pages stay thin: they compose feature components. Route-private components may sit next to a page.
  Source: `frontend/src/app/(dashboard)/wallets/dashboard/components/SpendingChart.tsx`

## Feature modules

- One folder per domain in `frontend/src/features/<name>`: `auth`, `debt`, `history`, `home`, `push`, `transaction`, `transactions`, `transfers`, `user`, `wallet`, `workspace`.
  Source: `frontend/src/features/README.md`
- Sub-folders used: `api/`, `components/`, `hooks/`, `types/`, plus `utils/` (`auth`, `history`) and `model/` (`transaction`). Not every feature has all of them.
  Source: `frontend/src/features/transaction/model/index.ts`, `frontend/src/features/history/utils`
- Keep feature code inside its feature. Code used by two or more features moves to shared folders.
  Source: `frontend/src/features/README.md`

## Shared code

- `frontend/src/components/ui`: shadcn-style primitives, see [03-design-system.md](03-design-system.md).
- `frontend/src/lib`: `apiClient.ts`, `i18n.ts`, `utils.ts` (`cn`), `utils/numericInput.ts`.
- `frontend/src/context`: `LanguageContext.tsx`, `PrivacyContext.tsx` (app-wide React contexts).
- `frontend/src/hooks` and `frontend/src/types` exist but are empty; hooks and types are per feature.

## Conventions

- Import alias `@/*` maps to `frontend/src/*`. Use it for cross-folder imports; use relative imports inside one feature.
  Source: `frontend/tsconfig.json`
- Components are PascalCase `.tsx` files (`WalletForm.tsx`); hooks are `useXxx.ts`; API modules are `auth.ts`, `userApi.ts`, `pushApi.ts` (camelCase or plain name).
  Source: `frontend/src/features/wallet/hooks/useWallets.ts`, `frontend/src/features/push/api/pushApi.ts`
- Package manager is pnpm; lint config is `frontend/eslint.config.mjs`. Build output is `standalone`.
  Source: `frontend/pnpm-lock.yaml`, `frontend/next.config.ts`

## Tests

- No test files and no test runner dependency exist under `frontend/src` or `frontend/package.json`.

## Known gaps

- Very large files: `frontend/src/lib/i18n.ts` (about 2470 lines, both dictionaries), `frontend/src/app/(dashboard)/layout.tsx` (about 600), `frontend/src/app/(dashboard)/profile/page.tsx` (about 480).
- `frontend/src/features/transactions` and `frontend/src/features/transaction` coexist with overlapping names; `frontend/src/features/auth/hooks` and `frontend/src/features/transactions/hooks` are empty.
