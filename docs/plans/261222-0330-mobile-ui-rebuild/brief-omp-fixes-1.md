Use ck:cook to implement this task.

Orchestrator review + browser QA of phases 02-12 (report: docs/plans/261222-0330-mobile-ui-rebuild/reports/reviewer-261222-mobile-ui.md, read it). Fix these, nothing else:

H1 (confirmed in browser): hard load of /partners/p1 on phone redirects to /partners. During hydration ResponsiveSwitch mounts the desktop tree first, and DesktopRedirect's effect fires. Fix in partners/[id]/page.tsx: DesktopRedirect only redirects when window.matchMedia("(min-width: 768px)").matches. Then grep every other desktop body wrapped by ResponsiveSwitch for effects with side effects (redirects, writes, localStorage writes, toasts) and guard them the same way if any.
M1: quickEntry.ts amountSign: repay where partner owes me (PartnerTra, wallet delta 0 on backend) must return undefined (no sign), consistent with history row. Payload unchanged.
M2: debt mode with debtOf(state) === 0 must fail validation (new issue "debtZero" with i18n message; list the key as MISSING_KEYS).
M3: QuickEntrySheet swap button (line ~186): swap the RESOLVED from/to wallet ids (what is shown), and validation must fail if toWalletId is not an existing eligible wallet.
L1: privacy: split row (QuickEntryRows.tsx ~102) and split panel (QuickEntrySplitPanel.tsx ~24) and repay prefill must respect hidden amounts like the rest of the app (usePrivacy / existing mask helper).
L2: MobileHistoryScreen.tsx ~68 load-more button shows the saving label while loading: use a loading label.
L3: Save disabled with no hint when no wallet/partner exists: show a short hint row (reuse existing empty-state copy if any).
L4: profile daily limit value shows "200,000đ" without space: use the mobile money format with " đ" (or bare comma number) consistent with other mobile rows.
Reduce duplicate useDebtPartners fetches on partner detail only if trivial (lift to one call and pass down); otherwise skip and say so.

Verify: tsc --noEmit, eslint on touched files, pnpm build. Same rules (no i18n.ts/globals.css/docs edits, no commit, desktop unchanged, files < ~200 lines).
End with Status line + list of fixes done/skipped + files changed + MISSING_KEYS block.
