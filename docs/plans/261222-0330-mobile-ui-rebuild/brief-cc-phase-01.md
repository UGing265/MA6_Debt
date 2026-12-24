Use ck:cook to implement this task (invoke the `cook` skill; if you lack it, follow its workflow: plan, implement, compile, test, no mocks).

Task: implement Phase 01 of the mobile UI rebuild plan EXACTLY as written in
docs/plans/261222-0330-mobile-ui-rebuild/phase-01-i18n-tokens-and-text-utils.md
(i18n `mobile` keys in vi + en, additive color tokens and animations in globals.css, new frontend/src/lib/utils/foldText.ts).

Repo: D:\AShiroru\ProgramCode\Project\Personal\MA6_Debt, branch feat/mobile-ui-redesign (shared with another worker, do NOT switch branch).
Read first: AGENTS.md (custom block), docs/systemmd/README.md, docs/systemmd/frontend/03-design-system.md and 07-coding-rules.md, plan.md in the same plan folder, then the phase file.

Files you own (only these): frontend/src/lib/i18n.ts, frontend/src/app/globals.css, frontend/src/lib/utils/foldText.ts (new). Do not touch any other file. Another worker is editing frontend/src/components/mobile/** and frontend/src/hooks/** at the same time.

Acceptance criteria: those in the phase file. Vietnamese must have correct accents. No em dash or en dash in UI copy. Keep "đối tác". English entries natural.
Verify: cd frontend && pnpm exec tsc --noEmit && pnpm exec eslint src/lib/i18n.ts src/lib/utils/foldText.ts (report exit codes).
Constraints: YAGNI/KISS/DRY, no new packages, no commit, no git stash/reset/checkout. Follow AGENTS.md.
End your reply with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT plus a 1-2 line summary.
