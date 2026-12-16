<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **MA6_Debt** (10979 symbols, 20053 relationships, 300 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> Index stale? Run `node .gitnexus/run.cjs analyze` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? `npx gitnexus analyze` (npm 11 crash → `npm i -g gitnexus`; #1939).

## Always Do

- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user. For unified PDG impact, add `mode: "pdg"` with optional `line: <N>` — it returns statement-level `affectedStatements` over CDG + REACHING_DEF and inter-procedural symbols in `interproceduralByDepth`/`byDepth`; no-layer/degraded PDG results are UNKNOWN-risk notes (`--pdg` layer).
- **MUST run `detect_changes()` before committing** to verify your changes only affect expected symbols and execution flows. For regression review, compare against the default branch: `detect_changes({scope: "compare", base_ref: "main"})`.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- When exploring unfamiliar code, use `query({search_query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `context({name: "symbolName"})`.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).
- For control/data dependence, `pdg_query({mode: "controls", target: "fileOrSymbol"})` answers "under what condition does X run?" (CDG, incl. guard clauses) and `pdg_query({mode: "flows", target, variable})` traces "where does variable Y flow?" (REACHING_DEF). `--pdg` layer.

## Never Do

- NEVER edit a function, class, or method without first running `impact` on it.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit changes without running `detect_changes()` to check affected scope.

## Resources

| Resource | Use for |
|----------|---------|
| `gitnexus://repo/MA6_Debt/context` | Codebase overview, check index freshness |
| `gitnexus://repo/MA6_Debt/clusters` | All functional areas |
| `gitnexus://repo/MA6_Debt/processes` | All execution flows |
| `gitnexus://repo/MA6_Debt/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
|------|---------------------|
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->

<!-- custom:start -->
# Custom Project Instructions

These instructions are maintained manually for MA6 Debt. Keep them outside the GitNexus-managed block above so GitNexus updates do not overwrite project-specific rules.

## Always Do

- **MUST prioritize GitNexus before other code discovery tools.** For codebase scanning, locating files/symbols, tracing flows, finding callers/usages, dependency checks, debugging paths, refactoring research, or impact questions, start with GitNexus (`query`, `context`, `impact`, `trace`, `cypher`, or resources). Use direct file reads, terminal search, or other tools only after GitNexus identifies targets, when GitNexus lacks coverage for the artifact type, or to verify exact source/test/build behavior.
- **MUST read `AGENTS.md` and `docs/systemmd/README.md` before planning or coding, then the `docs/systemmd/` files for the area you touch.** Pass this requirement on to every subagent and worker. `docs/systemmd/README.md` is the entry point and links to both canonical design-system files: `docs/docs/frontend/design-system.md` (tokens, typography, components) and `docs/docs/backend/design-system.md` (backend rulebook). `docs/docs/design-system.md` is legacy/general context only and must not override them. If a requested change conflicts with a rule, call it out and ask for explicit approval, or update the rule in the same change.
- **Keep `docs/systemmd/` lean and current.** Rules and conventions only, each with its source file; no feature logs, plans or test results. When a shared standard changes, update the owning file in the same change.
- **Plans and reports go in `docs/plans/<timestamp>-<name>/`.** `docs/done/` and `docs/plans/plan/` are history, never edit them. `docs/archived/RULES.md` is archived, do not follow it.

## Language and UI copy

- **MUST write code, identifiers, commit messages and code comments in English.**
- **The app ships in Vietnamese and English.** Route all user-facing UI copy (labels, descriptions, placeholders, button text, toasts, validation messages) through the typed dictionaries in `frontend/src/lib/i18n.ts` and consume them with `useLanguage()`. Add both languages. Never hard-code component strings.
- **No em dashes and no en dashes in UI copy.**
- **Keep the Vietnamese word "đối tác"** as the Vietnamese label for partner.
- **UI is for people:** no raw IDs, hashes or technical strings. Use a clear fallback when data is missing.

## Engineering and safety

- **Ask before installing a package.** Never delete configuration files.
- **Keep OpenAPI/Scalar correct** when endpoints change. Small focused commits. Build and test before claiming completion.
- **Before a change to a database with data:** back it up, show the SQL, and get approval. Never touch a real database or `.env*` and `appsettings*.json` secrets without being asked.
- **Never put secrets, tokens, VAPID values, connection strings, emails or tunnel hosts** in code, docs, tests or logs.

<!-- custom:end -->
