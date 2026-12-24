Use ck:cook to implement this task.

Phases 03-05 verified by orchestrator (tsc 0, your touched files eslint clean). Good work.

Task: implement phases 07, 08, 09, 10, 11, 12 in order, exactly as written in docs/plans/261222-0330-mobile-ui-rebuild/phase-07-*.md ... phase-12-*.md. Re-read plan.md "Decisions on open questions" and phase-00-parity-checklist.md: the user requires FULL functional parity with desktop ("hiển thị đầy đủ như web"): every action and every piece of data desktop shows on a page must be reachable on mobile. Visual source of truth: C:\Users\HP\ma6-ui-mock\index.html + app.js, and C:\Users\HP\ma6-ui-mock\missing-screens.html (auth, wallet/partner sheets, edit transaction).

After EACH phase: run its verify commands (tsc --noEmit, eslint on the files you touched; ignore pre-existing eslint errors in files you did not change) and print "PHASE NN: DONE|DONE_WITH_CONCERNS|BLOCKED + files". Continue to next phase without waiting. After phase 12 run `pnpm build` in frontend once and report its exit code.

Rules unchanged: AGENTS.md, GitNexus impact before editing existing symbols, desktop md+ must look identical (report each DESKTOP IMPACT edit), files under ~200 lines, no new packages, no commit, no git stash/reset/checkout. cc is working in parallel and OWNS frontend/src/app/(dashboard)/help/**, frontend/src/lib/i18n.ts, frontend/src/app/globals.css, docs/** : NEVER edit those. Missing i18n keys: list each as `t.mobile.<area>.<key> = "vi" / "en"` in a block titled MISSING_KEYS after each phase (tsc failing only on those keys is acceptable; orchestrator adds them).
End with: Status line + 1-2 line summary + full file list.
