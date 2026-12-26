# T3b: fixes after a live check of T3
Same rules and owned files as `brief-t3-omp.md`. The dev server of the orchestrator runs on port 3000: do not stop it, do not run `pnpm build` while it runs, use `npx --no-install tsc --noEmit` and eslint on your files.

1. BUG, find the root cause first: on a phone, after a fresh page load of `/wallets`, the first tap on the yellow "Trừ nhanh" button in `MobileBottomNav` opens nothing (no `role=dialog` even 3 s later, also when tapping 8 s after load). The second tap opens it. After an in-app navigation the first tap works. Look at the `session` and `lastSeen` state and the 400 ms timer in `QuickEntrySheet.tsx`, and at mounting. Say in your report whether the bug exists at HEAD (compare by reading `git show HEAD:<file>`). Fix it either way.
2. History rows for wallet adjustments: the title must be "Điều chỉnh ví", not "Chi" or "Nhận", without the "Tiêu dùng" / "Lương" tag and without repeating the label in the second line. Use a neutral icon and neutral amount color, on mobile and web, also in the dashboard's recent list and in the transaction detail title.
3. History rows on mobile: the wallet name is cut to "T." when a group and a tag share the line. Drop the "Tiêu dùng" tag when the row has a group.
4. "Theo nhóm": the month reads "Tháng 2026-12". Show "Tháng 12/2026" (en: "December 2026").
5. "Theo nhóm": ungrouped spending is in the ring but has no card. Add the card "Chưa phân nhóm" with the same tap behaviour and no child list.
6. "Theo nhóm": in an open card list only the groups with spending, with the currency like every other amount, and make the "3 nhóm" line count only those.
7. The `bolt` icon shows a hexagon nut. Use the Lucide `Zap` icon.
8. Quick entry on mobile: "Tất cả" is off screen behind the 4 chips. Put "Tất cả" at the right end of the "Nhóm" label line, always visible with a 44px target, and keep the chips in the scrolling row. On web keep it where it is.
9. Web adjust dialog: the number is small although the class asks for 3xl. Make it large like on mobile.
10. Transaction detail: "Không nhóm" as its own row is odd. Remove it, because the picker already offers "Chưa phân nhóm".
End with the Status line, commands and exit codes, and concerns.
