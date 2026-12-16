# Brief T1: PWA install support and service worker

Use ck:cook to implement this task. If you do not have the `cook` skill, follow its workflow: plan, implement, compile, test, no mocks.

Work context: D:/AShiroru/ProgramCode/Project/Personal/MA6_Debt (current branch, do not create a worktree or switch branch).

## Goal
Make the web app installable on iPhone through Add to Home Screen, so iOS allows Web Push. Fix the notification tag fallback. Make the Docker install see the pnpm config.

## Files you own (modify or create only these)
- `frontend/src/app/manifest.ts` (new)
- `frontend/src/app/layout.tsx`
- `frontend/public/sw.js`
- new icon files in `frontend/public/`
- `frontend/Dockerfile`

## Read first
- `AGENTS.md`, `docs/docs/frontend/design-system.md`
- `frontend/src/features/push/hooks/usePushNotifications.ts`
- section T1 of `docs/plans/261216-0001-push-reminders-and-debt-ledger/plan.md`

## Requirements
1. `manifest.ts` uses the Next.js metadata route. Name "MA6 Debt", `display: "standalone"`, `start_url: "/dashboard"`, `scope: "/"`, `id: "/"`. Take theme and background colors from the existing design tokens.
2. Icons: create real 192x192 and 512x512 PNG files from `frontend/public/MA6.png` (it is 2000x2000). Declared sizes must match the actual pixels. Do not add a new dependency for this.
3. `layout.tsx`: add `appleWebApp` metadata (capable, title). Keep all existing metadata.
4. `sw.js`: when the payload has no `tag`, the tag must be `group-type` (for example `system-push.test`). Today the default tag `ma6-debt` is merged in first, so that fallback never runs. When there is no usable payload at all, `ma6-debt` is fine. Change nothing else in its behavior.
5. `Dockerfile`: copy `pnpm-workspace.yaml` together with `package.json` and the lockfile before the install step.

## Acceptance criteria
- `pnpm exec tsc --noEmit`, `pnpm lint` and `node --check public/sw.js` pass in `frontend`. If lint fails on files you did not touch, report that and do not fix it.
- A dev server is already running on port 3000. Do not stop it, and do not run `pnpm build` while it runs. Check that `http://localhost:3000/manifest.webmanifest` returns 200 with the right JSON.

## Constraints
- YAGNI, KISS, DRY. No offline cache, no new package.
- Code and comments in English. No em or en dashes in UI copy.
- Run GitNexus `impact` before editing a function or component, as `AGENTS.md` requires.
- Another worker is editing `backend/` at the same time. Do not touch `backend/`.
- The working tree already has uncommitted changes from the user. Build on them and never revert, stash or discard them.
- No commit, no push, no `git stash`, `git reset` or `git checkout`. Do not read or print `.env*` files or secrets.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
