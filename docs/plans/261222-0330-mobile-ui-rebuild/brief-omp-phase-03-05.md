Use ck:cook to implement this task.

Phase 02 verified by orchestrator (tsc 0, eslint 0). Phase 01 by cc is DONE: all t.mobile.* keys, tokens (bg-paper-chip, text-amber-ink, text-money-green, bg-note-yellow-soft, bg-mint-soft, border-paper-line, motion-safe:animate-mobile-pop/bump/caret/fade, ease-sheet) and src/lib/utils/foldText.ts exist now. Use them.

Task: implement phases 03, 04, 05 in order, exactly as written in:
- docs/plans/261222-0330-mobile-ui-rebuild/phase-03-mobile-shell-header-nav-more-sheet.md
- docs/plans/261222-0330-mobile-ui-rebuild/phase-04-quick-entry-model-and-save-hook.md
- docs/plans/261222-0330-mobile-ui-rebuild/phase-05-quick-entry-sheet-ui.md
Re-read plan.md "Decisions on open questions" (Q6 nav centre: follow index.html; Q2 no PageHeader descriptions on mobile). Behaviour source of truth: C:\Users\HP\ma6-ui-mock\app.js (form(), splitView(), pick()/plist(), key(), save(), ACT mode/split) and index.html. API mapping (phase 04) must be exact: Chi = cash adjustment Debit, Thu = Credit, Có nợ Tôi trả = quick-deduct ToiTra + partnerId + debtAmount, Họ trả = PartnerTra.

After EACH phase: run its verify commands (tsc --noEmit, eslint on touched files) and print a line "PHASE 0X: DONE|BLOCKED + files". Continue to the next phase without waiting. After phase 05 run `pnpm build` in frontend once and report its exit code.

Rules: same as before (AGENTS.md, GitNexus impact before editing existing symbols, desktop md+ pixel-identical and report every DESKTOP IMPACT edit, files under ~200 lines, no new packages, no commit, no git stash/reset/checkout). NEVER edit frontend/src/lib/i18n.ts, frontend/src/app/globals.css or docs/** (owned by cc). Missing i18n keys: use a sensible t.mobile.* name and list each as `t.mobile.<area>.<key> = "vi text" / "en text"` in your final report; orchestrator will have cc add them (tsc will fail until then: that is acceptable only for those listed keys).
End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT + 1-2 line summary + full list of files created/modified.
