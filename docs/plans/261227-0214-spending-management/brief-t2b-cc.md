# T2b: admin polish after a live check
Same rules and owned files as `brief-t2-cc.md`. Another worker is editing the rest of `frontend/` right now, including other blocks of `i18n.ts`: re-read a file right before editing it and touch only your lines. Do not run `pnpm build`; run `pnpm exec tsc --noEmit` and eslint on your files.
1. The admin area renders in a system font. Use the same fonts as the user app (headings and body, see how the dashboard and auth screens get theirs).
2. No email: show nothing instead of "Chưa có".
3. Activity type `write` covers wallets, groups and partners too, not only transactions. Label it "Thay đổi dữ liệu" / "Changed data" everywhere, including the filter.
4. A missing or unknown page must never print "undefined": use the "Trang khác" label in the log, and show nothing in the account row.
5. Logging in to a locked account returns 401 with `errors.Unauthorized: ["This account has been locked."]`. Both login screens must show a translated message: "Tài khoản đã bị khóa" / "This account is locked". Keep every other login error as it is.
6. `LoginForm.tsx` shows a whole-file diff because its line endings changed. Restore the original line endings so that only real changes remain in `git diff`.
7. Phone width (390 px): check that the account rows, dropdown and expanded row fit without sideways scrolling.
End with the Status line, commands and exit codes, and concerns.
