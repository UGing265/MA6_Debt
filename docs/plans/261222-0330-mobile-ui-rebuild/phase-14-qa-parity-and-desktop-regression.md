# Phase 14: QA, parity tick, desktop regression

## Overview
- Worker: **cc**. Effort 3h (+ baseline capture 30 min BEFORE omp phase-03). Depends 13.
- No test runner exists (`frontend/package.json`: dev, build, start, lint only; no test files). Installing one needs user approval (AGENTS.md), so not planned. QA = static checks + manual matrix.

## Baseline capture (before phase-03)
With the current branch running (`pnpm dev` in `frontend`, do not stop an existing dev server), capture screenshots at 1280x800 and 768x1024 of: `/login`, `/register`, `/forgot-password`, `/reset-password?token=x`, `/dashboard`, `/wallets`, `/wallets/[a parent id]`, `/partners`, `/history`, `/history/[an id]`, `/quick-deduct`, `/transfer`, `/help`, `/profile`. Use any available browser tool (Chrome DevTools device toolbar or the agent browser tool); no package install. Save under `docs/plans/261222-0330-mobile-ui-rebuild/qa/baseline/` (not committed if large; ask lead).

## Steps
1. Static: `cd frontend && pnpm exec tsc --noEmit`; `pnpm exec eslint` on every changed file (`git diff --name-only main -- frontend/src`); `pnpm build` only when no dev server is using the workspace (07-coding-rules).
2. File size: every new file < 200 lines (`wc -l` on new files).
3. Copy: `grep -rnP "[\x{2013}\x{2014}]" frontend/src/app frontend/src/components/mobile` no new hits; no JSX literal copy in new files (spot check `>[A-Za-zÀ-ỹ]` in `_mobile` and `components/mobile`).
4. Desktop regression: re-capture the baseline list, compare visually side by side (or pixel diff with an existing tool if available). Any difference = bug for omp.
5. Mobile matrix at 375x812, 375x667, 390x844 (iOS Safari PWA if available):
   - phase-04 request table (DevTools Network payloads)
   - every row of phase-00 parity checklist: tick "seen/works", note ADDED rows for user review
   - privacy on: all amounts masked except the live entry amount
   - language en: no missing or vi strings
   - no horizontal scroll; 44px targets; keyboard (Tab, Esc closes sheets); reduced motion
   - hard reload on phone at each route: no desktop flash beyond one blank frame
   - resize across 768: tree swaps without crash
6. Report findings to lead (plain text), grouped: blocker / bug / cosmetic.

## Owned files
`docs/plans/261222-0330-mobile-ui-rebuild/qa/*` only. cc does not edit source; bugs go back to omp.

## Acceptance criteria
- tsc, eslint (no new errors), build pass.
- All parity rows ticked or listed as open questions.
- Desktop screenshots match baseline.

## Rollback
n/a (read-only phase).
