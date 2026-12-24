# Phase 02: Mobile primitives and the mobile/desktop split technique

## Overview
- Worker: **omp**. Priority P1. Effort 4h. Parallel with phase-01 (cc). Blocks 03..12.
- All files presentational or pure; labels come in as props, so no dependency on new i18n keys.

## Split technique (decision)
| Option | How | Pros | Cons |
|---|---|---|---|
| A. CSS dual render | Render mobile tree `md:hidden` and desktop tree `hidden md:block` side by side | Zero JS, no flash, SSR correct for both | Both trees mount: every data hook fetches twice (no shared cache, see `04-data-fetching-and-state.md` "no shared cache"), double effects (URL state hook in history, 60 s timers, listeners), double DOM, duplicate element ids |
| B. JS switch only | `useIsMobile()`; render one tree; server renders nothing until mounted | One mount, one fetch | Blank first paint on desktop too: DESKTOP IMPACT (first paint changes) |
| C. Hybrid (chosen) | Shell chrome (no data) by CSS like A. Page bodies by `ResponsiveSwitch`: `useSyncExternalStore(matchMedia("(max-width: 767.98px)"))`, server snapshot = desktop. Desktop tree wrapped in `<div className="hidden md:contents">`, mobile tree in `<div className="md:hidden">` | Desktop SSR and first paint unchanged (wrapper uses `display: contents` at md+, no box); one tree mounted after hydration, so one fetch set; client navigation never shows wrong tree (getSnapshot is used directly) | Hard reload on a phone: desktop tree hydrates hidden, then swaps to mobile on the next render, so one wasted fetch set per hard reload and a short blank frame. Accepted. |

Why C: requirement "desktop pixel-identical" rules out B; double fetch and double effects make A fragile with this data layer. Breakpoint = Tailwind `md` (768px): mobile is `< 768`.
Window resize across 768 swaps trees (state inside the old tree is lost; acceptable).

## Read first
Mockup CSS `C:\Users\HP\ma6-ui-mock\index.html` (`.row`, `.group`, `.hero`, `.sec`, `.day`, `.search`, `.chips`, `.seg`, `.sheet`, `.grab`, `.foot`, `.save`, `.li`, `.m2`, `.keys`, `.sw`, `.empty`), `missing-screens.html` styles (`.fl`, `.in`, `.eye`, `.danger`, `.notice`, `.rules`, `.hint`, `.err`), `frontend/src/components/ui/dialog.tsx` (Radix usage), `docs/docs/frontend/design-system.md` (44px targets, focus, reduced motion).

## Owned files (create)
- `frontend/src/hooks/useIsMobile.ts`: `useSyncExternalStore`; server snapshot `false`.
- `frontend/src/hooks/usePhysicalKeypad.ts`: `usePhysicalKeypad(enabled, onKey)`; listens `keydown` on window; ignores events whose target is `input`, `textarea`, `[contenteditable]`; maps `0-9` and `Backspace` to `onKey`.
- `frontend/src/lib/utils/keypadValue.ts`: pure `applyKeypadKey(value: number, key: string, opts: { fresh: boolean; max: number }): number` (`del` = floor /10, `000` appends three zeros, fresh overwrites, values over max ignored). Pure, no React.
- `frontend/src/components/mobile/ResponsiveSwitch.tsx` (props `mobile`, `desktop`)
- `frontend/src/components/mobile/BottomSheet.tsx`: Radix Dialog (`radix-ui` already installed) for focus trap, Esc, `aria-modal`; cream panel, radius 28 top, grab handle with pointer drag (close when dy > 90), max-h `94dvh`, safe-area bottom padding, slide via `transform` with `--ease-sheet`, overlay `bg-ink-black/50`; props `open`, `onOpenChange`, `title` (visually hidden if not shown), `children`, `footer`.
- `frontend/src/components/mobile/ActionSheet.tsx`: title, optional sub, items `{ key, icon, label, tone?: "danger", onSelect }`.
- `frontend/src/components/mobile/MobileHeaderBar.tsx`: title (24px, 20px when sub page), optional back button, optional action button (icon + aria label), eye button slot. 48px icon buttons.
- `frontend/src/components/mobile/MobileListRow.tsx`: avatar (initial or icon), title, sub, right value, tone (`danger`/`success`/none), chevron, `slim`/`plain`/`selected` variants; renders `button` or Next `Link` (`href`).
- `frontend/src/components/mobile/MobileGroup.tsx`: exports `MobileGroup`, `MobileDayLabel` (optional sticky), `MobileSectionHeader` (title + optional action), `MobileEmptyText`.
- `frontend/src/components/mobile/MobileSearchField.tsx`
- `frontend/src/components/mobile/MobileHero.tsx`: label, big value, optional split items, children (buttons).
- `frontend/src/components/mobile/MobileChips.tsx`: `variant: "chips" | "seg"`, options, value, onChange; horizontal scroll for chips.
- `frontend/src/components/mobile/MobileSwitchRow.tsx`: `role="switch"`, `aria-checked`, disabled, sub text.
- `frontend/src/components/mobile/MobileValueRow.tsx`: mockup `.li` (label left, value right, chevron).
- `frontend/src/components/mobile/MobileTextField.tsx`: mockup `.fl/.in`, password eye toggle (labels via props), error text.
- `frontend/src/components/mobile/BigAmount.tsx`: props `value`, `sign?: "+" | "-"`, `tone`, `active`, `bump`, `size: "lg" | "md"`; digits via `toLocaleString("en-US")`, commas wrapped in amber span, small amber "đ" (label prop), auto font 48/40/32 by formatted length (<=9, <=11, else) for `lg`, 40 for `md`, zero state dimmed, caret when active, renders as button (`aria-label` prop).
- `frontend/src/components/mobile/Keypad.tsx`: 3x4 grid 1-9, 000, 0, delete icon (aria label prop); 48px keys, 38px when `max-height: 780px`.

Icons: lucide-react only (`House`, `Wallet`, `Zap`, `Users`, `Ellipsis`, `Eye`, `EyeOff`, `Clock`, `ArrowLeftRight`, `CircleHelp`, `Settings`, `Search`, `ChevronRight`, `ChevronLeft`, `Plus`, `Star`, `Pencil`, `Trash2`, `X`, `Delete`).

## Steps
1. Write `useIsMobile`, `ResponsiveSwitch`; check `"use client"` on each client file.
2. Port mockup CSS to Tailwind classes with phase-01 tokens; px sizes as in mockup; `motion-safe:` on animations; `cursor-pointer`; visible focus ring `focus-visible:outline-amber-ink`.
3. Keep each file < 200 lines; no business logic, no data fetching, no i18n import (labels as props).

## Acceptance criteria
- Each file compiles, < 200 lines, no hard-coded user copy.
- `ResponsiveSwitch` SSR output equals desktop tree inside a `display: contents` wrapper at md+.
- Touch targets >= 44px; reduced motion disables pop/bump/caret/slide.

## Verify
`cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint src/components/mobile src/hooks src/lib/utils/keypadValue.ts`

## Risks
Radix Dialog + custom transform animation conflict (mitigate: use `forceMount` + data-state classes). Drag handle vs scroll (handle only, `touch-action:none`). Rollback: delete new files (nothing imports them yet).
