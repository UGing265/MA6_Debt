# Brief T5b (frontend): back to two payer choices

T6 is accepted. The user decided that a partner paying a bill and a partner handing over cash are ONE concept, and a third choice is confusing. Remove payer mode 2 from the UI completely. Same repo, branch and constraints as T5. Another worker is editing `backend/`: do not touch it.

Files you own: `frontend/src/features/{transaction,debt,history,push}/`, `RecentHistoryPanel.tsx`, `frontend/src/lib/i18n.ts`.

## Rules
| PayerMode | Wallet | Partner balance | Vietnamese | English |
|---|---|---|---|---|
| 0 ToiTra | -Total | +Debt | Tôi trả | I paid |
| 1 PartnerTra | 0 | -Debt | Họ trả | They paid |

## Requirements
1. Remove `PartnerDuaTien`, its labels, copy, branches and the "full debt" code that existed only for it. Do not leave dead code or unused i18n keys. Keep one shared `PayerMode` enum.
2. The quick form and `DebtDialog` show exactly two choices, side by side also at 375px. Use the labels above everywhere a mode is shown, so one thing has one name.
3. `PartnerRepaymentDialog`: the partner side uses mode 1 again, as default when the partner owes the user. Debt goes down, the wallet does not change. The projected balance stays correct.
4. Keep: neutral amount plus "Ví không thay đổi" for mode 1 with `amount = 0`, normal display of old mode 1 rows with a positive amount, and the repay tag based on the note marker.
5. Keep the English copy fixes from T5 and all T6 work.
6. Small push fix: the language can also be changed on the home page, where the push hook is not mounted, so the device can keep the old language. When the profile push card loads and this device is already subscribed, make sure the server has the current language. Send at most one request per real difference, for example by remembering the last language sent in `localStorage`. Wait until the saved UI language has loaded, so the default language is never sent by mistake.

## Acceptance
- `grep -rniE "DuaTien|gaveYouMoney|partnerGaveYou|whoGave|isFullDebt" frontend/src` finds nothing.
- `pnpm exec tsc --noEmit` exits 0, eslint on changed files has no new error. No `pnpm build`, do not stop the dev server.
- Do not create or change real data in the running app. No commit, push, stash, reset or checkout. Do not read `.env*`. Copy has correct Vietnamese accents and no em or en dashes.

End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary.
