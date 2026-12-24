---
title: "Mobile UI rebuild (below md) from approved HTML mockups"
description: "New mobile shell, B2 quick-entry sheet and all mobile screens with full feature and display parity; desktop stays pixel-identical."
status: completed
priority: P1
effort: 52.5h
branch: feat/mobile-ui-redesign
tags: [frontend, mobile, pwa, ui, i18n, parity]
created: 2026-12-22
---

# Mobile UI rebuild

Mockups (source of truth): `C:\Users\HP\ma6-ui-mock\index.html` + `app.js` (B2), `missing-screens.html` (auth, wallet/partner/transaction sheets).
Rules: `AGENTS.md` custom block, `docs/systemmd/README.md`, `docs/systemmd/frontend/01..07`, `docs/docs/frontend/design-system.md`. Every worker reads them first, runs GitNexus `impact` before editing an existing symbol, never commits.

## Core decisions
- Split: shell chrome by CSS (`md:hidden` / `hidden md:flex`); page bodies by `ResponsiveSwitch` (one JS-picked tree, server snapshot = desktop, desktop wrapped in `hidden md:contents`). Details: phase-02.
- Placement: presentational blocks `src/components/mobile/`, viewport hook `src/hooks/`, screens route-private `app/<group>/<route>/_mobile/`, pure logic in feature `model/`/`utils/`, history rows `features/history/components/mobile/`. No new feature-to-feature imports.
- Quick entry: one sheet mounted in dashboard layout, opened via `context/MobileChromeContext.tsx`.
- Parity contract: [phase-00-parity-checklist.md](phase-00-parity-checklist.md) (feature + displayed-info table, ADDED rows need user review).
- No backend change, no new package, no test runner: verify with `tsc`, `eslint`, `pnpm build`, manual matrix (phase-14).

## Phases
| # | Phase | Worker | Depends | Effort | Status |
|---|---|---|---|---|---|
| 00 | [Parity checklist (contract)](phase-00-parity-checklist.md) | n/a | none | 0 | ready |
| 01 | [i18n keys, tokens, foldText](phase-01-i18n-tokens-and-text-utils.md) | cc | none | 3h | pending |
| 02 | [Mobile primitives + split technique](phase-02-mobile-primitives-and-responsive-switch.md) | omp | none | 4h | pending |
| 03 | [Shell: header, bottom nav, more sheet](phase-03-mobile-shell-header-nav-more-sheet.md) | omp | 01, 02 | 3h | pending |
| 04 | [Quick entry model + save hook](phase-04-quick-entry-model-and-save-hook.md) | omp | 03 | 2.5h | pending |
| 05 | [Quick entry sheet UI (B2)](phase-05-quick-entry-sheet-ui.md) | omp | 04 | 5h | pending |
| 06 | [Help screen + early docs](phase-06-help-screen-and-early-docs.md) | cc | 01, 03 | 2.5h | pending |
| 07 | [Home /dashboard](phase-07-home-screen.md) | omp | 05 | 4h | pending |
| 08 | [Wallets + wallet sheets](phase-08-wallets-screens-and-sheets.md) | omp | 07 | 5h | pending |
| 09 | [Partners + /partners/[id] + partner sheets](phase-09-partners-screens-detail-route-and-sheets.md) | omp | 07 | 5h | pending |
| 10 | [History + tx detail + edit/debt sheets](phase-10-history-transaction-detail-and-sheets.md) | omp | 07 | 5h | pending |
| 11 | [Settings /profile](phase-11-settings-profile-screen.md) | omp | 03 | 4.5h | pending |
| 12 | [Auth screens](phase-12-auth-screens.md) | omp | 02 | 4h | pending |
| 13 | [Final docs + catalogs](phase-13-final-docs-and-catalogs.md) | cc | 05, 07..12 | 2h | pending |
| 14 | [QA, parity tick, desktop regression](phase-14-qa-parity-and-desktop-regression.md) | cc | 13 | 3h | pending |

## Lanes (parallel only across lanes; owned files disjoint)
- omp: 02 -> 03 -> 04 -> 05 -> 07 -> 08 -> 09 -> 10 -> 11 -> 12
- cc: 01 -> 06 (after omp 03) -> key requests on demand -> 13 -> 14
- cc alone edits `frontend/src/lib/i18n.ts`, `frontend/src/app/globals.css`, `docs/**`. omp sends missing keys as a list (phase-01 protocol).
- Baseline desktop screenshots (phase-14 list) taken by cc BEFORE omp starts phase-03.

## DESKTOP IMPACT (all flagged, all expected visually neutral)
1. Wrapper `<div class="hidden md:contents">` around desktop page trees (phases 05, 07..12).
2. Dashboard header `flex` -> `hidden md:flex`, mobile-only main padding (03).
3. Root `viewport` export with `viewport-fit=cover` (03, Q1).
4. Auth layout chrome classes prefixed `md:` (12).
5. New route `/partners/[id]` redirects to `/partners` at md+ (09).

## Key risks
Hard-reload blank frame on mobile; duplicate fetches (sheets mount lazily); client-side history chips over paged data; scope size (~50 new files) vs 200-line limit; ADDED rows may be rejected by user (isolated per row, cheap to drop).

## Decisions on open questions (orchestrator, user asleep, user pre-approved A-Z run)
Q1 yes, add viewport-fit=cover; verify landing/auth on mobile. Q2 drop PageHeader descriptions on mobile. Q3 fixed 7 bars like mockup. Q4 landing `/` untouched. Q5 `/wallet`, `/workspace` untouched. Q6 follow index.html (main approved mockup). Q7 mobile follows mockup: bare comma numbers in lists, " đ" on heroes and big amounts; desktop keeps formatVnd; document exception (phase 06/13). Q8 mobile uses mockup #15803D. Q9 keep desktop semantics (username or email), label it so. Q10 accept client-side chips. Q11 no backend max found in validators; keep cap.
Baseline desktop screenshots: orchestrator takes them if the app runs locally; otherwise desktop regression = diff review (wrapper-only changes) + build.
