# Brief T7: project rules and `docs/systemmd/`

T5b is accepted. The approved migration `AddReminderSettings` is now in `backend/src/Persistence/Migrations` and applied. Implement section "T7" of `plan.md` in this folder. The user calls systemmd important, so be thorough and precise. Documents only.

Read first: `plan.md` (T7 and the business rules on top), `AGENTS.md`, `docs/archived/RULES.md`, `docs/docs/**/*.md`, then the code each document describes. For style and depth only, you may read (never edit) `D:\AShiroru\LessonFPT\semester 8\project-prn-prm\RecipeHub\AGENTS.md` and `...\RecipeHub\docs\systemmd\`. Its stack differs, so never copy a statement without checking it against this repo.

Files you own: `docs/systemmd/**` (new), `AGENTS.md` custom block only, `CLAUDE.md` outside the GitNexus block only, `docs/docs/backend/design-system.md`, `docs/docs/frontend/design-system.md`, `docs/docs/DOCUMENTATION_INDEX.md`, `docs/docs/DOCUMENTATION_SUMMARY.md`.

## Decisions
1. Describe the code as it really is. If code breaks a sensible rule (for example files over a size limit, or existing lint errors), write the rule and one short "Known gaps" line. Do not describe wishes as facts.
2. Payer modes are exactly two: 0 ToiTra "Tôi trả / I paid", 1 PartnerTra "Họ trả / They paid". Include the user's rule: do not add concepts or choices to the ledger UI just to be more exact. Wallets are deliberately approximate, negative wallets are allowed, and money paid out counts as spending even when a partner owes part of it.
3. Mode 1 rows created before this branch can have a positive `Amount`. Document how code treats them.
4. `AGENTS.md` now says UI labels must be in English, but the app ships Vietnamese and English. Correct it: code, identifiers and comments in English; UI copy in both languages through `frontend/src/lib/i18n.ts`; no em or en dashes in UI copy. The user decided to keep the Vietnamese word "đối tác".
5. Keep GitNexus-first in `AGENTS.md`. Point its "read the design system" rule at `docs/systemmd/README.md` as the entry point, and keep the two design-system files reachable from there.
6. Every `docs/systemmd` file stays short, about 40 to 120 lines, with the rule first and the source file after it.

## Acceptance
- Every path, symbol, route, config key and command you name exists. Check them with a script and report the result. All relative links resolve.
- No rule stated in two places: one home, links elsewhere.
- No secrets, VAPID values, connection strings, user data, email addresses or tunnel hosts. Do not open `.env*` or print values from `appsettings*.json`.
- GitNexus blocks in `AGENTS.md` and `CLAUDE.md` are byte-for-byte unchanged. `git status` shows no change from you outside the owned files.
- `docs/done/` and `docs/plan/` stay untouched as history.
- No build needed. No commit, push, stash, reset or checkout. Do not run or stop any server, and do not access the database.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary and any rule you found broken in the code.
