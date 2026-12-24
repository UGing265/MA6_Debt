# Phase 13: Final docs and catalogs

## Overview
- Worker: **cc**. Effort 2h. Depends 05, 07..12 done. Docs only.

## Read first
`docs/systemmd/governance.md` (catalog upkeep), `docs/systemmd/README.md` (counts + recount commands), `docs/systemmd/frontend/06-page-and-feature-catalog.md`, `01-architecture-and-folders.md`, `02-layout-and-navigation.md`, `04-data-fetching-and-state.md`, `docs/systemmd/flows.md`, the final file tree (`git status`, `find frontend/src -path "*_mobile*"`).

## Owned files (modify)
- `docs/systemmd/README.md`: page count via `find frontend/src/app -name page.tsx | wc -l` (expected 20).
- `docs/systemmd/frontend/06-page-and-feature-catalog.md`: row for `/partners/[id]` (mobile only, desktop redirects); note per page "mobile screen: `<route>/_mobile/...`"; components list adds `components/mobile/*`; history feature adds `components/mobile/*`, `utils/mobileHistoryKind.ts`; transaction feature adds `model/quickEntry.ts`.
- `docs/systemmd/frontend/01-architecture-and-folders.md`: final tree (all `_mobile` folders, `hooks/` files, `MobileChromeContext`), update file counts and the "Known gaps" (`hooks/` no longer empty; layout size).
- `docs/systemmd/frontend/02-layout-and-navigation.md`: routes list adds `/partners/[id]`; auth layout mobile behaviour.
- `docs/systemmd/frontend/04-data-fetching-and-state.md`: `MobileChromeContext` (header config + quick entry request), localStorage keys `ma6.recentWalletIds`, `ma6.recentPartnerIds`; lazy-mounted sheets to avoid duplicate fetches.
- `docs/systemmd/flows.md`: mobile quick entry flow (centre button -> sheet -> adjustment / quick-deduct / transfer endpoints).

## Acceptance criteria
- Every path and symbol in changed docs exists (check with `ls`/`grep`).
- No plans or logs in `docs/systemmd`; no em/en dashes; one home per rule.

## Verify
`grep -rnP "[\x{2013}\x{2014}]" docs/systemmd` (no new hits); manual path check list.

## Rollback
Revert docs files.
