Use ck:cook to implement this task.

omp finished phases 07-12 (home, wallets, partners + /partners/[id], history, settings, auth). Code is frozen for you: read only.
Task: implement docs/plans/261222-0330-mobile-ui-rebuild/phase-13-final-docs-and-catalogs.md exactly. Docs only. Describe what the code actually does (verify every path/symbol you mention with grep). Also record in the docs these decisions: register password chip says 6+ (matches desktop schema min 6); mobile edit transaction uses datetime-local to keep time of day; mobile lists use bare comma numbers, hero/big amounts use " đ".
Files you own: docs/** only (plus frontend/src/lib/i18n.ts only if a doc reveals a missing key). No em/en dashes. No commit, no git stash/reset/checkout.
End with: Status line + 1-2 line summary + files changed.
