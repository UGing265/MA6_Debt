Use ck:cook to implement this task (plan is already approved, skip the approval gates).

# Part A: backend fixes found when running the real API (do these first)
1. `POST /api/presence` accepted page `<x>` and stored it. Cause: `ValidationBehavior` never runs for commands that implement plain `IRequest`, because of its `where TRequest : IRequest<TResponse>` constraint. Make presence validation really run (for example `IRequest<Unit>`). Check every NEW void command of this branch that has a validator. Do NOT change `ValidationBehavior` itself: it would switch on old validators for password and profile, which is a separate decision for the user. Add a test that goes through the MediatR pipeline.
2. A user with no usable refresh token must be `signedOut` at once, even when seen within 2 minutes.
3. Leave admin accounts out of the admin user list and counts.
4. The daily limit used to match the note "Transfer to " case-sensitively. Restore exactly that for the daily limit, so old numbers cannot change, and pin it with a test.
Then build and test the backend. The orchestrator has an API process running from `backend/src/API/bin`; if the build cannot copy files, build with `-o` to a temp folder outside the repo, and do not kill any process.

# Part B: T3, groups and wallet adjustment in the web app
Read `plan.md` in this folder and the demo files in `demo/project/`: `Main.dc.html`, `Picker.dc.html`, `EditGroup.dc.html`, `History.dc.html`, `BigGroup.dc.html`, `WebSpending.dc.html`, `WebEntry.dc.html`, `Wallet.dc.html`, `WebWallet.dc.html`. They are a reference, about 70%. The user wants the EXISTING screens extended: same components, tokens, spacing and sheets as today, and few words. No explanatory paragraphs, no helper sentences.

Owned files: `frontend/**` except `frontend/src/app/admin/**`, `frontend/src/features/admin/**`, `frontend/src/features/presence/**`. Another worker is finishing those now and has edited `i18n.ts`, the dashboard layout, the login form and auth types. Re-read those files right before editing, and keep its changes.

Build on mobile and web:
1. New feature folder `features/spending-groups`: API client, types, hook, the color and icon maps, and the picker plus create and edit forms.
2. Quick deduct ("Trừ nhanh"): one row of up to 4 suggested groups plus "Tất cả". Picking is optional and tapping again clears it. "Tất cả" opens a sheet (web: the existing dialog style) with groups listed under their big group, a "+" to create, and a pencil to edit. Creating a group picks an existing big group or creates one in place. The new group is selected right away. Also add the row to the mobile cash adjustment entry when money goes out.
3. Edit group: name, icon, big group, hide. Edit big group: name, 6 colors, the switch "Tính vào hạn mức ngày", hide. Hidden ones are in a collapsed list and can be shown again.
4. History: two tabs, "Theo ngày" (unchanged) and "Theo nhóm". The second has a month switcher, a half ring chart in plain SVG and one card per big group. Tapping a slice makes it thicker, fades the others, shows name, percent and amount in the middle, and outlines and opens the matching card. Tapping again resets. Tapping a card does the same. Slices are keyboard reachable and labelled. Ungrouped spending is a gray slice "Chưa phân nhóm".
5. History rows and transaction detail show the group icon and name, or "Điều chỉnh ví" for adjustments. In the detail, the group can be changed at any time, also for a locked month. A toggle marks an old entry as a wallet adjustment (hidden for transactions with a partner and for transfers).
6. Wallet adjustment: mobile, one more action next to the existing ones on the wallet detail screen. Web, a button on each child wallet and in the overview card. It opens the existing sheet or dialog with the wallet name, a big number input for the real balance and a small pill with the difference ("Ít hơn app 200.000 ₫" / "Nhiều hơn app ..." / "Đúng rồi"). Save is off when there is no difference. Negative balances are allowed.
7. After saving, balances, history, chart and daily limit refresh. Loading, empty and error states exist.

Acceptance: `pnpm lint` has no new errors compared with HEAD, `pnpm exec tsc --noEmit` and `pnpm build` pass in `frontend/`. All copy in vi and en, no em or en dashes, 44px touch targets, no emoji icons, no raw ids shown, reduced motion respected.

Rules: follow the repo AGENTS.md: read it and docs/systemmd/README.md plus the files for your area first, use GitNexus first for discovery, run impact analysis before editing symbols and report HIGH or CRITICAL risk. YAGNI, KISS, DRY. No new packages. Files under 200 lines where practical. Do NOT commit, push, stash, reset, checkout. Do NOT open or print .env* or appsettings* values. Do NOT connect to any database and do NOT start the API.
End with: Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT, plus a 1-2 line summary, the commands you ran with exit codes, and open concerns.
