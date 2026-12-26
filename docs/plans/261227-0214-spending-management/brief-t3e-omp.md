# T3e: tap artefacts on the group ring, and two admin nits

Same rules as `brief-t3-omp.md`. Run GitNexus impact before editing. No commit, no browser needed, do not touch port 3000.
Owned files: `GroupRing.tsx`, `GroupStats.tsx`, `AdminActivityRow.tsx`, `AdminUserRow.tsx`, `AdminUserExpanded.tsx`, `adminFormat.ts` and the admin keys in `i18n.ts`.

1. `GroupRing.tsx`: tapping a slice on a phone shows a blue rectangle around the arc. It looks like a bug. Cause: the default tap highlight, and an outline that follows the bounding box of the path. On each slice set `-webkit-tap-highlight-color: transparent` and never draw an outline (`outline-none`, also for `focus-visible`, and make sure it beats the global `*:focus-visible` rule in `globals.css`). Keyboard focus must stay visible: show it on the arc itself with `focus-visible:[stroke-width:30]`. Also set `touch-action: manipulation` and `user-select: none` on the svg.
2. `GroupStats.tsx`: the open card goes from a 1px to a 2px border, so the content moves. Keep a 1px border in the group color and add the second pixel with an inset box shadow, so nothing shifts. Make the tap highlight of the card button and the month buttons transparent too.
3. `AdminActivityRow.tsx`: on phones right-align the time, like the device under it. Desktop stays as it is.
4. Account that was never online: show only "Chưa từng online" as its status, without "Đã đăng xuất" and "Không rõ", in the row on phone and desktop. Other accounts stay as they are.

Run `npx --no-install tsc --noEmit` and eslint on the changed files. End with the Status line.
