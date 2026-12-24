Use ck:cook to implement this task (invoke the `cook` skill; if you lack it, follow its workflow: plan, implement, compile, test, no mocks).

Task: implement Phase 02 of the mobile UI rebuild plan EXACTLY as written in
docs/plans/261222-0330-mobile-ui-rebuild/phase-02-mobile-primitives-and-responsive-switch.md

You are the "omp" worker for the whole plan: later phases 03, 04, 05, 07..12 will be sent to you one batch at a time in this same session. Do ONLY phase 02 now.

Repo: D:\AShiroru\ProgramCode\Project\Personal\MA6_Debt, branch feat/mobile-ui-redesign (shared with another worker "cc", do NOT switch branch, no git stash/reset/checkout).
Read first: AGENTS.md (custom block: GitNexus first, i18n rules, no dashes in UI copy, no raw IDs), docs/systemmd/README.md and docs/systemmd/frontend/*.md, docs/docs/frontend/design-system.md, docs/plans/261222-0330-mobile-ui-rebuild/plan.md (incl. "Decisions on open questions" and DESKTOP IMPACT), phase-00-parity-checklist.md, then the phase file. Look-and-behaviour source of truth: C:\Users\HP\ma6-ui-mock\index.html + app.js.
Run GitNexus impact before editing any existing symbol (AGENTS.md). Desktop (md and up) must stay pixel-identical; if a change could alter desktop, state it in your report.

File ownership: only files listed as owned in phase-02. The cc worker concurrently owns frontend/src/lib/i18n.ts, frontend/src/app/globals.css, frontend/src/lib/utils/foldText.ts: NEVER edit those. If you need i18n keys or tokens not yet present, use the planned names (t.mobile.*, tokens from phase-01) since cc is adding them now; list any key that is missing from the phase-01 list in your report as `t.mobile.<area>.<key> = "vi text"`.
Verify: commands in the phase file (tsc --noEmit, eslint on your files). Keep each file under ~200 lines.
Constraints: YAGNI/KISS/DRY, no new packages, no commit.
End your reply with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT plus a 1-2 line summary, and a list of files created/modified.
