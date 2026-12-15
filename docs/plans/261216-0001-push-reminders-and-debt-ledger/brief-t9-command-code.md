# Brief T9 (frontend docs): page catalog, UI architecture, coding rules

Documentation only, no source changes. T8 is accepted. The user wants a reader to understand the whole web app from `docs/systemmd/` alone. Another worker owns everything in `docs/systemmd/` outside `frontend/` at the same time.

## Files you own
- `docs/systemmd/frontend/**` only

## What to write

1. **`06-page-and-feature-catalog.md` (new).**
   - Every `page.tsx` under `frontend/src/app`: route, purpose, main component, feature folder, API endpoints it ends up calling, login required or not. 18 were counted on 2026-12-16; recount. Mark redirects and thin wrappers as such.
   - Every folder in `frontend/src/features`: purpose, subfolders, main components and hooks, API functions with method and path, file count. Say so if a folder is empty or unused.
   - Shared components, contexts, hooks and lib modules: name, purpose, when to use.
2. **`01-architecture-and-folders.md` (extend).** Real folder tree of `frontend/src`. What belongs in `app`, `features`, `components`, `context`, `hooks`, `lib`, `types`, and what must not. Allowed import direction between them. How a page reaches the API: page, feature component, hook, API function, `apiFetch`. Provider order from the root layout. Which files are client components and why.
3. **`07-coding-rules.md` (new).** Concrete rules followed by the current code: naming, file placement, component size, hooks, forms and validation, loading/empty/error states, i18n for all copy in both languages, money format with comma, dates, accessibility, what to run before finishing. One short real example. Where the code breaks a rule, say so under Known gaps. Link to an existing rule instead of repeating it.

## Rules
- Every statement comes from the current code. Trace each API call to its function; do not guess from names.
- English, plain sentences, no em or en dashes. Each file under 300 lines.
- No secrets or user data. Do not read `.env*`.
- No commit, push, stash, reset or checkout. Do not stop the dev server.

## Acceptance
- Every `page.tsx` has exactly one row and every `features/*` folder is listed.
- Every `/api/...` path used in `frontend/src` appears in the catalog.
- Every relative link, path and symbol exists.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
